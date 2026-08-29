export type Theme = {
  background: string;
  border: string;
  stroke: string;
  ring: string;
  fire: string;
  currStreakNum: string;
  sideNums: string;
  currStreakLabel: string;
  sideLabels: string;
  dates: string;
  excludeDaysLabel: string;
  backgroundGradient?: string;
};

export type StreakRange = {
  start: string;
  end: string;
  length: number;
};

export type ContributionStats = {
  mode: "daily" | "weekly";
  totalContributions: number;
  firstContribution: string;
  longestStreak: StreakRange;
  currentStreak: StreakRange;
  excludedDays?: string[];
};

export type CardParams = {
  user?: string;
  theme?: string;
  hide_border?: string;
  hide_total_contributions?: string;
  hide_current_streak?: string;
  hide_longest_streak?: string;
  border_radius?: string;
  card_width?: string;
  card_height?: string;
  locale?: string;
  date_format?: string;
  short_numbers?: string;
  disable_animations?: string;
  exclude_days?: string;
  type?: string;
  mode?: string;
  year?: string;
  timezone?: string;
  // theme color overrides
  background?: string;
  ring?: string;
  fire?: string;
  currStreakNum?: string;
  sideNums?: string;
  currStreakLabel?: string;
  sideLabels?: string;
  dates?: string;
  excludeDaysLabel?: string;
  stroke?: string;
  border?: string;
  [key: string]: string | undefined;
};
