import { getRequestedTheme } from "./theme";
import type { CardParams, ContributionStats, Theme } from "./types";

const LABELS = {
  totalContributions: "Total Contributions",
  currentStreak: "Current Streak",
  longestStreak: "Longest Streak",
  weekStreak: "Week Streak",
  longestWeekStreak: "Longest Week Streak",
  present: "Present",
  excluding: (days: string) => `Excluding ${days}`,
};

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function formatDate(dateString: string, format: string | undefined, locale: string): string {
  const date = new Date(`${dateString}T00:00:00Z`);
  const currentYear = new Date().getUTCFullYear();
  const isCurrentYear = date.getUTCFullYear() === currentYear;

  if (format) {
    // support a very small subset of custom tokens: Y, F, M, j, d
    const months = [
      "January", "February", "March", "April", "May", "June",
      "July", "August", "September", "October", "November", "December",
    ];
    const shortMonths = months.map((m) => m.slice(0, 3));
    const replacements: Record<string, string> = {
      Y: String(date.getUTCFullYear()),
      F: months[date.getUTCMonth()],
      M: shortMonths[date.getUTCMonth()],
      j: String(date.getUTCDate()),
      d: String(date.getUTCDate()).padStart(2, "0"),
    };
    let out = "";
    for (const ch of format) {
      out += replacements[ch] ?? ch;
    }
    return escapeHtml(out);
  }

  const formatter = new Intl.DateTimeFormat(locale, {
    month: "short",
    day: "numeric",
    year: isCurrentYear ? undefined : "numeric",
    timeZone: "UTC",
  });
  return escapeHtml(formatter.format(date));
}

function utf8Strlen(str: string): number {
  return Array.from(str).length;
}

function wordWrap(str: string, width: number): string {
  const words = str.split(" ");
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    if (current && utf8Strlen(current) + 1 + utf8Strlen(word) > width) {
      lines.push(current);
      current = word;
    } else {
      current = current ? `${current} ${word}` : word;
    }
  }
  if (current) lines.push(current);
  return lines.join("\n");
}

function splitLines(text: string, maxChars: number, line1Offset: number): string {
  if (maxChars > 0 && utf8Strlen(text) > maxChars && !text.includes("\n")) {
    if (text.includes(" - ")) {
      text = text.replace(" - ", "\n- ");
    } else {
      text = wordWrap(text, maxChars);
    }
  }
  text = escapeHtml(text);
  const match = text.match(/^(.*)\n([\s\S]*)$/);
  if (match) {
    return `<tspan x='0' dy='${line1Offset}'>${match[1]}</tspan><tspan x='0' dy='16'>${match[2]}</tspan>`;
  }
  return text;
}

function getCardWidth(params: CardParams, numColumns: number): number {
  const defaultWidth = 495;
  const minimumWidth = 100 * numColumns;
  return Math.max(minimumWidth, parseInt(params.card_width || "", 10) || defaultWidth);
}

function getCardHeight(params: CardParams): number {
  const defaultHeight = 195;
  const minimumHeight = 170;
  return Math.max(minimumHeight, parseInt(params.card_height || "", 10) || defaultHeight);
}

function formatNumber(num: number, locale: string, useShortNumbers: boolean): string {
  if (!useShortNumbers) {
    return new Intl.NumberFormat(locale).format(num);
  }
  const units = ["", "K", "M", "B", "T"];
  let i = 0;
  let n = num;
  while (n >= 1000 && i < units.length - 1) {
    n /= 1000;
    i++;
  }
  n = Math.round(n * 10) / 10;
  return `${new Intl.NumberFormat(locale).format(n)}${units[i]}`;
}

/**
 * Generate the SVG streak stats card. Ported from generateCard() in card.php.
 * (Labels are English-only; the original's full i18n system was not ported.)
 */
export function generateCard(stats: ContributionStats, params: CardParams): string {
  const theme = getRequestedTheme(params);
  const locale = params.locale || "en";
  const direction: "ltr" | "rtl" = "ltr";
  const dateFormat = params.date_format;
  const borderRadius = params.border_radius ? parseFloat(params.border_radius) : 4.5;

  const showTotalContributions = params.hide_total_contributions !== "true";
  const showCurrentStreak = params.hide_current_streak !== "true";
  const showLongestStreak = params.hide_longest_streak !== "true";
  const numColumns =
    Number(showTotalContributions) + Number(showCurrentStreak) + Number(showLongestStreak);

  const cardWidth = getCardWidth(params, numColumns);
  const rectWidth = cardWidth - 1;
  const columnWidth = numColumns > 0 ? cardWidth / numColumns : 0;

  const cardHeight = getCardHeight(params);
  const rectHeight = cardHeight - 1;
  const heightOffset = (cardHeight - 195) / 2;

  const barOffsets = [-999, -999];
  for (let i = 0; i < numColumns - 1; i++) {
    barOffsets[i] = columnWidth * (i + 1);
  }
  const columnOffsets: number[] = [];
  for (let i = 0; i < numColumns; i++) {
    columnOffsets.push(columnWidth / 2 + columnWidth * i);
  }

  let nextColumnIndex = 0;
  const totalContributionsOffset = showTotalContributions ? columnOffsets[nextColumnIndex++] : -999;
  const currentStreakOffset = showCurrentStreak ? columnOffsets[nextColumnIndex++] : -999;
  const longestStreakOffset = showLongestStreak ? columnOffsets[nextColumnIndex++] : -999;

  const barHeightOffsets = [28 + heightOffset / 2, 170 + heightOffset];
  const sideHeightOffsets = [48 + heightOffset, 84 + heightOffset, 114 + heightOffset];
  const currentStreakHeightOffset = [
    48 + heightOffset,
    108 + heightOffset,
    145 + heightOffset,
    71 + heightOffset,
    19.5 + heightOffset,
  ];

  const useShortNumbers = params.short_numbers === "true";

  const totalContributions = formatNumber(stats.totalContributions, locale, useShortNumbers);
  const firstContribution = formatDate(stats.firstContribution, dateFormat, locale);
  const totalContributionsRange = `${firstContribution} - ${LABELS.present}`;

  const currentStreak = formatNumber(stats.currentStreak.length, locale, useShortNumbers);
  const currentStreakStart = formatDate(stats.currentStreak.start, dateFormat, locale);
  const currentStreakEnd = formatDate(stats.currentStreak.end, dateFormat, locale);
  let currentStreakRange = currentStreakStart;
  if (currentStreakStart !== currentStreakEnd) currentStreakRange += ` - ${currentStreakEnd}`;

  const longestStreak = formatNumber(stats.longestStreak.length, locale, useShortNumbers);
  const longestStreakStart = formatDate(stats.longestStreak.start, dateFormat, locale);
  const longestStreakEnd = formatDate(stats.longestStreak.end, dateFormat, locale);
  let longestStreakRange = longestStreakStart;
  if (longestStreakStart !== longestStreakEnd) longestStreakRange += ` - ${longestStreakEnd}`;

  const maxCharsPerLineLabels = numColumns > 0 ? Math.floor(cardWidth / numColumns / 7.5) : 0;
  const totalContributionsText = splitLines(LABELS.totalContributions, maxCharsPerLineLabels, -9);
  const currentStreakText = splitLines(
    stats.mode === "weekly" ? LABELS.weekStreak : LABELS.currentStreak,
    maxCharsPerLineLabels,
    -9,
  );
  const longestStreakText = splitLines(
    stats.mode === "weekly" ? LABELS.longestWeekStreak : LABELS.longestStreak,
    maxCharsPerLineLabels,
    -9,
  );

  const maxCharsPerLineDates = numColumns > 0 ? Math.floor(cardWidth / numColumns / 6) : 0;
  const totalContributionsRangeSplit = splitLines(totalContributionsRange, maxCharsPerLineDates, 0);
  const currentStreakRangeSplit = splitLines(currentStreakRange, maxCharsPerLineDates, 0);
  const longestStreakRangeSplit = splitLines(longestStreakRange, maxCharsPerLineDates, 0);

  let excludedDaysMarkup = "";
  if (stats.excludedDays && stats.excludedDays.length > 0) {
    const offset = 5;
    const excludingDaysText = LABELS.excluding(stats.excludedDays.join(", "));
    excludedDaysMarkup = `<g style='isolation: isolate'>
                <g transform='translate(${offset},187)'>
                    <text stroke-width='0' text-anchor='right' fill='${theme.excludeDaysLabel}' stroke='none' font-family='"Segoe UI", Ubuntu, sans-serif' font-weight='400' font-size='10px' font-style='normal' style='opacity: 0; animation: fadein 0.5s linear forwards 0.9s'>
                        * ${escapeHtml(excludingDaysText)}
                    </text>
                </g>
            </g>`;
  }

  return `<svg xmlns='http://www.w3.org/2000/svg' xmlns:xlink='http://www.w3.org/1999/xlink'
                style='isolation: isolate' viewBox='0 0 ${cardWidth} ${cardHeight}' width='${cardWidth}px' height='${cardHeight}px' direction='${direction}'>
        <style>
            @keyframes currstreak {
                0% { font-size: 3px; opacity: 0.2; }
                80% { font-size: 34px; opacity: 1; }
                100% { font-size: 28px; opacity: 1; }
            }
            @keyframes fadein {
                0% { opacity: 0; }
                100% { opacity: 1; }
            }
        </style>
        <defs>
            <clipPath id='outer_rectangle'>
                <rect width='${cardWidth}' height='${cardHeight}' rx='${borderRadius}'/>
            </clipPath>
            <mask id='mask_out_ring_behind_fire'>
                <rect width='${cardWidth}' height='${cardHeight}' fill='white'/>
                <ellipse id='mask-ellipse' cx='${currentStreakOffset}' cy='32' rx='13' ry='18' fill='black'/>
            </mask>
            ${theme.backgroundGradient || ""}
        </defs>
        <g clip-path='url(#outer_rectangle)'>
            <g style='isolation: isolate'>
                <rect stroke='${theme.border}' fill='${theme.background}' rx='${borderRadius}' x='0.5' y='0.5' width='${rectWidth}' height='${rectHeight}'/>
            </g>
            <g style='isolation: isolate'>
                <line x1='${barOffsets[0]}' y1='${barHeightOffsets[0]}' x2='${barOffsets[0]}' y2='${barHeightOffsets[1]}' vector-effect='non-scaling-stroke' stroke-width='1' stroke='${theme.stroke}' stroke-linejoin='miter' stroke-linecap='square' stroke-miterlimit='3'/>
                <line x1='${barOffsets[1]}' y1='${barHeightOffsets[0]}' x2='${barOffsets[1]}' y2='${barHeightOffsets[1]}' vector-effect='non-scaling-stroke' stroke-width='1' stroke='${theme.stroke}' stroke-linejoin='miter' stroke-linecap='square' stroke-miterlimit='3'/>
            </g>
            <g style='isolation: isolate'>
                <g transform='translate(${totalContributionsOffset}, ${sideHeightOffsets[0]})'>
                    <text x='0' y='32' stroke-width='0' text-anchor='middle' fill='${theme.sideNums}' stroke='none' font-family='"Segoe UI", Ubuntu, sans-serif' font-weight='700' font-size='28px' font-style='normal' style='opacity: 0; animation: fadein 0.5s linear forwards 0.6s'>
                        ${totalContributions}
                    </text>
                </g>
                <g transform='translate(${totalContributionsOffset}, ${sideHeightOffsets[1]})'>
                    <text x='0' y='32' stroke-width='0' text-anchor='middle' fill='${theme.sideLabels}' stroke='none' font-family='"Segoe UI", Ubuntu, sans-serif' font-weight='400' font-size='14px' font-style='normal' style='opacity: 0; animation: fadein 0.5s linear forwards 0.7s'>
                        ${totalContributionsText}
                    </text>
                </g>
                <g transform='translate(${totalContributionsOffset}, ${sideHeightOffsets[2]})'>
                    <text x='0' y='32' stroke-width='0' text-anchor='middle' fill='${theme.dates}' stroke='none' font-family='"Segoe UI", Ubuntu, sans-serif' font-weight='400' font-size='12px' font-style='normal' style='opacity: 0; animation: fadein 0.5s linear forwards 0.8s'>
                        ${totalContributionsRangeSplit}
                    </text>
                </g>
            </g>
            <g style='isolation: isolate'>
                <g transform='translate(${currentStreakOffset}, ${currentStreakHeightOffset[1]})'>
                    <text x='0' y='32' stroke-width='0' text-anchor='middle' fill='${theme.currStreakLabel}' stroke='none' font-family='"Segoe UI", Ubuntu, sans-serif' font-weight='700' font-size='14px' font-style='normal' style='opacity: 0; animation: fadein 0.5s linear forwards 0.9s'>
                        ${currentStreakText}
                    </text>
                </g>
                <g transform='translate(${currentStreakOffset}, ${currentStreakHeightOffset[2]})'>
                    <text x='0' y='21' stroke-width='0' text-anchor='middle' fill='${theme.dates}' stroke='none' font-family='"Segoe UI", Ubuntu, sans-serif' font-weight='400' font-size='12px' font-style='normal' style='opacity: 0; animation: fadein 0.5s linear forwards 0.9s'>
                        ${currentStreakRangeSplit}
                    </text>
                </g>
                <g mask='url(#mask_out_ring_behind_fire)'>
                    <circle cx='${currentStreakOffset}' cy='${currentStreakHeightOffset[3]}' r='40' fill='none' stroke='${theme.ring}' stroke-width='5' style='opacity: 0; animation: fadein 0.5s linear forwards 0.4s'></circle>
                </g>
                <g transform='translate(${currentStreakOffset}, ${currentStreakHeightOffset[4]})' stroke-opacity='0' style='opacity: 0; animation: fadein 0.5s linear forwards 0.6s'>
                    <path d='M -12 -0.5 L 15 -0.5 L 15 23.5 L -12 23.5 L -12 -0.5 Z' fill='none'/>
                    <path d='M 1.5 0.67 C 1.5 0.67 2.24 3.32 2.24 5.47 C 2.24 7.53 0.89 9.2 -1.17 9.2 C -3.23 9.2 -4.79 7.53 -4.79 5.47 L -4.76 5.11 C -6.78 7.51 -8 10.62 -8 13.99 C -8 18.41 -4.42 22 0 22 C 4.42 22 8 18.41 8 13.99 C 8 8.6 5.41 3.79 1.5 0.67 Z M -0.29 19 C -2.07 19 -3.51 17.6 -3.51 15.86 C -3.51 14.24 -2.46 13.1 -0.7 12.74 C 1.07 12.38 2.9 11.53 3.92 10.16 C 4.31 11.45 4.51 12.81 4.51 14.2 C 4.51 16.85 2.36 19 -0.29 19 Z' fill='${theme.fire}' stroke-opacity='0'/>
                </g>
                <g transform='translate(${currentStreakOffset}, ${currentStreakHeightOffset[0]})'>
                    <text x='0' y='32' stroke-width='0' text-anchor='middle' fill='${theme.currStreakNum}' stroke='none' font-family='"Segoe UI", Ubuntu, sans-serif' font-weight='700' font-size='28px' font-style='normal' style='animation: currstreak 0.6s linear forwards'>
                        ${currentStreak}
                    </text>
                </g>
            </g>
            <g style='isolation: isolate'>
                <g transform='translate(${longestStreakOffset}, ${sideHeightOffsets[0]})'>
                    <text x='0' y='32' stroke-width='0' text-anchor='middle' fill='${theme.sideNums}' stroke='none' font-family='"Segoe UI", Ubuntu, sans-serif' font-weight='700' font-size='28px' font-style='normal' style='opacity: 0; animation: fadein 0.5s linear forwards 1.2s'>
                        ${longestStreak}
                    </text>
                </g>
                <g transform='translate(${longestStreakOffset}, ${sideHeightOffsets[1]})'>
                    <text x='0' y='32' stroke-width='0' text-anchor='middle' fill='${theme.sideLabels}' stroke='none' font-family='"Segoe UI", Ubuntu, sans-serif' font-weight='400' font-size='14px' font-style='normal' style='opacity: 0; animation: fadein 0.5s linear forwards 1.3s'>
                        ${longestStreakText}
                    </text>
                </g>
                <g transform='translate(${longestStreakOffset}, ${sideHeightOffsets[2]})'>
                    <text x='0' y='32' stroke-width='0' text-anchor='middle' fill='${theme.dates}' stroke='none' font-family='"Segoe UI", Ubuntu, sans-serif' font-weight='400' font-size='12px' font-style='normal' style='opacity: 0; animation: fadein 0.5s linear forwards 1.4s'>
                        ${longestStreakRangeSplit}
                    </text>
                </g>
            </g>
            ${excludedDaysMarkup}
        </g>
    </svg>`;
}

/**
 * Generate an SVG error card, matching the "sad face" style of the original.
 */
export function generateErrorCard(message: string, params: CardParams): string {
  const theme = getRequestedTheme(params);
  const borderRadius = params.border_radius ? parseFloat(params.border_radius) : 4.5;

  const cardWidth = getCardWidth(params, 1);
  const rectWidth = cardWidth - 1;
  const centerOffset = cardWidth / 2;

  const cardHeight = getCardHeight(params);
  const rectHeight = cardHeight - 1;
  const heightOffset = (cardHeight - 195) / 2;
  const errorLabelOffset = cardHeight / 2 + 10.5;

  return `<svg xmlns='http://www.w3.org/2000/svg' xmlns:xlink='http://www.w3.org/1999/xlink' style='isolation: isolate' viewBox='0 0 ${cardWidth} ${cardHeight}' width='${cardWidth}px' height='${cardHeight}px'>
        <defs>
            <clipPath id='outer_rectangle'>
                <rect width='${cardWidth}' height='${cardHeight}' rx='${borderRadius}'/>
            </clipPath>
            ${theme.backgroundGradient || ""}
        </defs>
        <g clip-path='url(#outer_rectangle)'>
            <g style='isolation: isolate'>
                <rect stroke='${theme.border}' fill='${theme.background}' rx='${borderRadius}' x='0.5' y='0.5' width='${rectWidth}' height='${rectHeight}'/>
            </g>
            <g style='isolation: isolate'>
                <g transform='translate(${centerOffset}, ${errorLabelOffset})'>
                    <text x='0' y='50' dy='0.25em' stroke-width='0' text-anchor='middle' fill='${theme.sideLabels}' stroke='none' font-family='"Segoe UI", Ubuntu, sans-serif' font-weight='400' font-size='14px' font-style='normal'>
                        ${escapeHtml(message)}
                    </text>
                </g>
                <defs>
                    <mask id='cut-off-area'>
                        <rect x='0' y='0' width='500' height='500' fill='white' />
                        <ellipse cx='${centerOffset}' cy='31' rx='13' ry='18'/>
                    </mask>
                </defs>
                <g transform='translate(${centerOffset}, ${heightOffset})'>
                    <path fill='${theme.fire}' d='M0,35.8c-25.2,0-45.7,20.5-45.7,45.7s20.5,45.8,45.7,45.8s45.7-20.5,45.7-45.7S25.2,35.8,0,35.8z M0,122.3c-11.2,0-21.4-4.5-28.8-11.9c-2.9-2.9-5.4-6.3-7.4-10c-3-5.7-4.6-12.1-4.6-18.9c0-22.5,18.3-40.8,40.8-40.8 c10.7,0,20.4,4.1,27.7,10.9c3.8,3.5,6.9,7.7,9.1,12.4c2.6,5.3,4,11.3,4,17.6C40.8,104.1,22.5,122.3,0,122.3z'/>
                    <path fill='${theme.fire}' d='M4.8,93.8c5.4,1.1,10.3,4.2,13.7,8.6l3.9-3c-4.1-5.3-10-9-16.6-10.4c-10.6-2.2-21.7,1.9-28.3,10.4l3.9,3 C-13.1,95.3-3.9,91.9,4.8,93.8z'/>
                    <circle fill='${theme.fire}' cx='-15' cy='71' r='4.9'/>
                    <circle fill='${theme.fire}' cx='15' cy='71' r='4.9'/>
                </g>
            </g>
        </g>
    </svg>`;
}

/**
 * Strip animations from an SVG (for disable_animations=true).
 */
export function removeAnimations(svg: string): string {
  return svg
    .replace(/<style>[\s\S]*?<\/style>/gm, "")
    .replace(/opacity: 0;/gm, "opacity: 1;")
    .replace(/animation: fadein[^;'"]+/gm, "opacity: 1;")
    .replace(/animation: currstreak[^;'"]+/gm, "font-size: 28px;");
}

export type { Theme };
