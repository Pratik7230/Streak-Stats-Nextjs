import { NextRequest, NextResponse } from "next/server";
import { GitHubApiError, getContributionDates, getContributionGraphs } from "@/lib/github";
import { getContributionStats, getCurrentDate, getWeeklyContributionStats, normalizeDays } from "@/lib/stats";
import { generateCard, generateErrorCard, removeAnimations } from "@/lib/card";
import type { CardParams } from "@/lib/types";

export const runtime = "nodejs";
// Cache each user's card at the edge/CDN for 24h, same as the original project's Cache-Control header.
export const revalidate = 86400;

function paramsFromSearchParams(searchParams: URLSearchParams): CardParams {
  const params: CardParams = {};
  searchParams.forEach((value, key) => {
    params[key] = value;
  });
  return params;
}

function svgResponse(svg: string): NextResponse {
  return new NextResponse(svg, {
    status: 200,
    headers: {
      "Content-Type": "image/svg+xml",
      "Cache-Control": "public, max-age=86400",
    },
  });
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const params = paramsFromSearchParams(searchParams);
  const user = params.user;

  if (!user) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  try {
    const startingYear = params.year ? parseInt(params.year, 10) : undefined;
    const graphs = await getContributionGraphs(user, startingYear);
    const today = getCurrentDate(params.timezone);
    const contributions = getContributionDates(graphs, today);

    const excludedDays = params.exclude_days ? normalizeDays(params.exclude_days.split(",")) : [];

    const stats =
      params.mode === "weekly"
        ? getWeeklyContributionStats(contributions)
        : getContributionStats(contributions, excludedDays);

    if (params.type === "json") {
      return NextResponse.json(stats);
    }

    let svg = generateCard(stats, params);
    if (params.disable_animations === "true") {
      svg = removeAnimations(svg);
    }
    return svgResponse(svg);
  } catch (error) {
    const message = error instanceof Error ? error.message : "An unknown error occurred.";
    const code = error instanceof GitHubApiError ? error.code : 500;

    if (params.type === "json") {
      return NextResponse.json({ error: message, code }, { status: code });
    }

    // Always return HTTP 200 for the SVG error card so GitHub's image proxy
    // (Camo) renders it instead of showing a broken image, matching the original.
    const svg = generateErrorCard(message, params);
    return svgResponse(svg);
  }
}
