import type { ContributionStats } from "./types";

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function normalizeDays(days: string[]): string[] {
  return days
    .map((d) => {
      const trimmed = d.trim().toLowerCase();
      const normalized = trimmed.charAt(0).toUpperCase() + trimmed.slice(1, 3);
      return DAY_NAMES.includes(normalized) ? normalized : null;
    })
    .filter((d): d is string => d !== null);
}

function dayOfWeek(date: string): string {
  // date is Y-m-d; compute day-of-week name in UTC to avoid tz drift
  const d = new Date(`${date}T00:00:00Z`);
  return DAY_NAMES[d.getUTCDay()];
}

function isExcludedDay(date: string, excludedDays: string[]): boolean {
  if (excludedDays.length === 0) return false;
  return excludedDays.includes(dayOfWeek(date));
}

/**
 * Get current date (Y-m-d) for a given IANA timezone identifier.
 */
export function getCurrentDate(timezone?: string, now: Date = new Date()): string {
  try {
    const formatter = new Intl.DateTimeFormat("en-CA", {
      timeZone: timezone || "UTC",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
    // en-CA formats as YYYY-MM-DD
    return formatter.format(now);
  } catch {
    throw new Error("Invalid timezone.");
  }
}

/**
 * Compute daily streak stats from a map of date -> contribution count.
 * Ported from getContributionStats() in stats.php.
 */
export function getContributionStats(
  contributions: Record<string, number>,
  excludedDays: string[] = [],
): ContributionStats {
  const dates = Object.keys(contributions).sort();
  if (dates.length === 0) {
    throw new Error("No contributions found.");
  }

  const today = dates[dates.length - 1];
  const first = dates[0];

  const stats: ContributionStats = {
    mode: "daily",
    totalContributions: 0,
    firstContribution: "",
    longestStreak: { start: first, end: first, length: 0 },
    currentStreak: { start: first, end: first, length: 0 },
    excludedDays,
  };

  for (const date of dates) {
    const count = contributions[date];
    stats.totalContributions += count;

    if (count > 0 || (stats.currentStreak.length > 0 && isExcludedDay(date, excludedDays))) {
      stats.currentStreak.length++;
      stats.currentStreak.end = date;
      if (stats.currentStreak.length === 1) {
        stats.currentStreak.start = date;
      }
      if (!stats.firstContribution) {
        stats.firstContribution = date;
      }
      if (stats.currentStreak.length > stats.longestStreak.length) {
        stats.longestStreak.start = stats.currentStreak.start;
        stats.longestStreak.end = stats.currentStreak.end;
        stats.longestStreak.length = stats.currentStreak.length;
      }
    } else if (date !== today) {
      stats.currentStreak.length = 0;
      stats.currentStreak.start = today;
      stats.currentStreak.end = today;
    }
  }

  return stats;
}

function getPreviousSunday(date: string): string {
  const d = new Date(`${date}T00:00:00Z`);
  const day = d.getUTCDay();
  d.setUTCDate(d.getUTCDate() - day);
  return d.toISOString().slice(0, 10);
}

/**
 * Compute weekly streak stats from a map of date -> contribution count.
 * Ported from getWeeklyContributionStats() in stats.php.
 */
export function getWeeklyContributionStats(contributions: Record<string, number>): ContributionStats {
  const dates = Object.keys(contributions).sort();
  if (dates.length === 0) {
    throw new Error("No contributions found.");
  }

  const thisWeek = getPreviousSunday(dates[dates.length - 1]);
  const firstWeek = getPreviousSunday(dates[0]);

  const stats: ContributionStats = {
    mode: "weekly",
    totalContributions: 0,
    firstContribution: "",
    longestStreak: { start: firstWeek, end: firstWeek, length: 0 },
    currentStreak: { start: firstWeek, end: firstWeek, length: 0 },
  };

  const weeks: Record<string, number> = {};
  for (const date of dates) {
    const week = getPreviousSunday(date);
    if (!(week in weeks)) weeks[week] = 0;
    const count = contributions[date];
    if (count > 0) {
      weeks[week] += count;
      if (!stats.firstContribution) {
        stats.firstContribution = date;
      }
    }
  }

  const weekKeys = Object.keys(weeks).sort();
  for (const week of weekKeys) {
    const count = weeks[week];
    stats.totalContributions += count;

    if (count > 0) {
      stats.currentStreak.length++;
      stats.currentStreak.end = week;
      if (stats.currentStreak.length === 1) {
        stats.currentStreak.start = week;
      }
      if (stats.currentStreak.length > stats.longestStreak.length) {
        stats.longestStreak.start = stats.currentStreak.start;
        stats.longestStreak.end = stats.currentStreak.end;
        stats.longestStreak.length = stats.currentStreak.length;
      }
    } else if (week !== thisWeek) {
      stats.currentStreak.length = 0;
      stats.currentStreak.start = thisWeek;
      stats.currentStreak.end = thisWeek;
    }
  }

  return stats;
}
