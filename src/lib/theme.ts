import themesJson from "./themes.json";
import cssColorsJson from "./css-colors.json";
import type { CardParams, Theme } from "./types";

const THEMES = themesJson as Record<string, Omit<Theme, "backgroundGradient">>;
const CSS_COLORS = new Set(cssColorsJson as string[]);

const HEX_RE = /^([a-f0-9]{3}|[a-f0-9]{4}|[a-f0-9]{6}|[a-f0-9]{8})$/;
const GRADIENT_RE = /^-?[0-9]+,[a-f0-9]{3,8}(,[a-f0-9]{3,8})+$/;

export const THEME_NAMES = Object.keys(THEMES).sort();

function normalizeThemeName(theme: string): string {
  return theme.toLowerCase().replace(/_/g, "-");
}

/**
 * Resolve the final theme (colors + optional background gradient markup)
 * for a card, applying theme selection, per-property overrides, hide_border,
 * and gradient backgrounds. Mirrors getRequestedTheme() in card.php.
 */
export function getRequestedTheme(params: CardParams): Theme {
  const selectedTheme = normalizeThemeName(params.theme || "default");
  const base = THEMES[selectedTheme] || THEMES["default"];
  const theme: Theme = { ...base };

  const properties = Object.keys(base) as (keyof Omit<Theme, "backgroundGradient">)[];
  for (const prop of properties) {
    const raw = params[prop];
    if (raw === undefined) continue;
    const value = raw.toLowerCase();
    if (HEX_RE.test(value)) {
      theme[prop] = `#${value}`;
    } else if (CSS_COLORS.has(value)) {
      theme[prop] = value;
    } else if (prop === "background" && GRADIENT_RE.test(value)) {
      theme[prop] = value;
    }
  }

  if (params.hide_border === "true") {
    theme.border = "#0000";
  }

  let gradient = "";
  const backgroundParts = (theme.background || "").split(",");
  if (backgroundParts.length >= 3) {
    theme.background = "url(#gradient)";
    const angle = backgroundParts[0];
    const colors = backgroundParts.slice(1);
    gradient = `<linearGradient id='gradient' gradientTransform='rotate(${angle})' gradientUnits='userSpaceOnUse'>`;
    colors.forEach((color, index) => {
      const offset = (index * 100) / (colors.length - 1);
      gradient += `<stop offset='${offset}%' stop-color='#${color}' />`;
    });
    gradient += "</linearGradient>";
  }
  theme.backgroundGradient = gradient;

  return theme;
}
