// GitHub GraphQL client with a rotating pool of tokens (TOKEN, TOKEN2, TOKEN3, ...)
// mirroring the original PHP project's token-pool behavior.

type ContributionDay = { contributionCount: number; date: string };
type ContributionWeek = { contributionDays: ContributionDay[] };

type GraphQLUserResponse = {
  data?: {
    user?: {
      createdAt: string;
      contributionsCollection: {
        contributionYears: number[];
        contributionCalendar: { weeks: ContributionWeek[] };
      };
    };
  };
  errors?: { message: string; type?: string }[];
};

// In-memory token pool. Note: in serverless environments each cold start
// gets a fresh pool from env vars; a token removed for rate-limiting only
// stays removed for the lifetime of that runtime instance.
let ALL_TOKENS: string[] | null = null;

function loadTokens(): string[] {
  if (ALL_TOKENS) return ALL_TOKENS;
  const tokens: string[] = [];
  if (process.env.TOKEN) tokens.push(process.env.TOKEN);
  let index = 2;
  while (process.env[`TOKEN${index}`]) {
    tokens.push(process.env[`TOKEN${index}`] as string);
    index++;
  }
  ALL_TOKENS = tokens;
  return tokens;
}

export class GitHubApiError extends Error {
  code: number;
  constructor(message: string, code: number) {
    super(message);
    this.code = code;
  }
}

function getToken(): string {
  const tokens = loadTokens();
  if (tokens.length === 0) {
    throw new GitHubApiError("There is no GitHub token available.", 500);
  }
  return tokens[Math.floor(Math.random() * tokens.length)];
}

function removeToken(token: string): void {
  if (!ALL_TOKENS) return;
  ALL_TOKENS = ALL_TOKENS.filter((t) => t !== token);
  if (ALL_TOKENS.length === 0) {
    throw new GitHubApiError(
      "We are being rate-limited! Check https://git.io/streak-ratelimit for details.",
      429,
    );
  }
}

function buildContributionGraphQuery(user: string, year: number): string {
  const start = `${year}-01-01T00:00:00Z`;
  const end = `${year}-12-31T23:59:59Z`;
  return `query {
        user(login: "${user}") {
            createdAt
            contributionsCollection(from: "${start}", to: "${end}") {
                contributionYears
                contributionCalendar {
                    weeks {
                        contributionDays {
                            contributionCount
                            date
                        }
                    }
                }
            }
        }
    }`;
}

async function requestGraphQL(query: string, token: string): Promise<GraphQLUserResponse> {
  const response = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      Authorization: `bearer ${token}`,
      "Content-Type": "application/json",
      Accept: "application/vnd.github.v4.idl",
      "User-Agent": "GitHub-Readme-Streak-Stats-NextJS",
    },
    body: JSON.stringify({ query }),
    cache: "no-store",
  });
  const decoded = (await response.json().catch(() => null)) as GraphQLUserResponse | null;
  return decoded ?? {};
}

async function fetchYear(user: string, year: number): Promise<GraphQLUserResponse> {
  let token = getToken();
  let query = buildContributionGraphQuery(user, year);
  let decoded = await requestGraphQL(query, token);

  if (!decoded?.data?.user || (decoded.errors && decoded.errors.length > 0)) {
    const message = decoded?.errors?.[0]?.message ?? "An API error occurred.";
    const errorType = decoded?.errors?.[0]?.type ?? "";

    if (errorType === "NOT_FOUND") {
      throw new GitHubApiError("Could not find a user with that name.", 404);
    }
    if (message.includes("rate limit exceeded")) {
      removeToken(token);
    }

    // retry once with a (possibly different) token
    token = getToken();
    query = buildContributionGraphQuery(user, year);
    decoded = await requestGraphQL(query, token);

    if (!decoded?.data?.user) {
      const retryMessage = decoded?.errors?.[0]?.message ?? "An API error occurred.";
      if (retryMessage.includes("rate limit exceeded")) {
        removeToken(token);
      }
      throw new GitHubApiError(`Failed to retrieve contributions for ${user} (${year}): ${retryMessage}`, 500);
    }
  }

  return decoded;
}

export type ContributionGraphs = Record<number, GraphQLUserResponse>;

/**
 * Fetch contribution graphs for all relevant years for a user,
 * mirroring the original getContributionGraphs() logic.
 */
export async function getContributionGraphs(
  user: string,
  startingYear?: number,
): Promise<ContributionGraphs> {
  const currentYear = new Date().getUTCFullYear();
  const responses: ContributionGraphs = {};

  const currentYearResponse = await fetchYear(user, currentYear);
  responses[currentYear] = currentYearResponse;

  const createdAt = currentYearResponse.data?.user?.createdAt;
  if (!createdAt) {
    throw new GitHubApiError("Failed to retrieve contributions. This is likely a GitHub API issue.", 500);
  }
  const userCreatedYear = parseInt(createdAt.split("-")[0], 10);
  const minimumYear = Math.max(startingYear || userCreatedYear, 2005);

  const yearsToRequest: number[] = [];
  for (let y = minimumYear; y < currentYear; y++) yearsToRequest.push(y);

  const contributionYears = currentYearResponse.data?.user?.contributionsCollection.contributionYears ?? [];
  const firstContributionYear = contributionYears[contributionYears.length - 1] ?? userCreatedYear;
  if (firstContributionYear < 2005) {
    yearsToRequest.unshift(firstContributionYear);
  }

  const results = await Promise.all(
    yearsToRequest.map(async (year) => {
      try {
        return { year, response: await fetchYear(user, year) };
      } catch {
        // skip years that fail after retry, matching original behavior
        return null;
      }
    }),
  );
  for (const result of results) {
    if (result) responses[result.year] = result.response;
  }

  return responses;
}

/**
 * Flatten contribution graphs into a map of date -> contribution count,
 * counting only up to "today" (plus tomorrow if it already has contributions,
 * to account for timezone edge cases), mirroring getContributionDates().
 */
export function getContributionDates(
  graphs: ContributionGraphs,
  today: string,
): Record<string, number> {
  const contributions: Record<string, number> = {};
  const tomorrow = new Date(`${today}T00:00:00Z`);
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
  const tomorrowStr = tomorrow.toISOString().slice(0, 10);

  const years = Object.keys(graphs)
    .map(Number)
    .sort((a, b) => a - b);

  for (const year of years) {
    const weeks = graphs[year].data?.user?.contributionsCollection.contributionCalendar.weeks ?? [];
    for (const week of weeks) {
      for (const day of week.contributionDays) {
        if (day.date <= today || (day.date === tomorrowStr && day.contributionCount > 0)) {
          contributions[day.date] = day.contributionCount;
        }
      }
    }
  }
  return contributions;
}
