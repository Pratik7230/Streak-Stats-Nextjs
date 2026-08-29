# GitHub Readme Streak Stats — Next.js port

A Next.js port of [github-readme-streak-stats](https://github.com/pratik7230/github-readme-streak-stats):
generates an SVG "streak stats" card (total contributions, current streak, longest streak) for a
GitHub profile, so you can embed it in a `README.md`.

- `GET /api?user=<username>` — returns the SVG card (this is the URL you embed in your README)
- `GET /` — a customizer/demo page: pick a username, theme, and options, and copy the markdown snippet
- 166 themes ported from the original project, plus full custom-color and gradient-background support
- Multiple GitHub token support with automatic rotation/removal on rate limits

## 1. Get a GitHub token

Create a [personal access token](https://github.com/settings/tokens) (classic or fine-grained;
no special scopes are required to read public contribution data — a token with no scopes checked
still works, since it just needs to authenticate).

## 2. Configure environment variables

Copy `.env.example` to `.env.local` and fill in your token:

```bash
cp .env.example .env.local
```

```
TOKEN=ghp_your_token_here
# optional: add more tokens to rotate across, reducing rate-limit errors
# TOKEN2=ghp_...
# TOKEN3=ghp_...
```

## 3. Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000 to use the customizer, or hit the API directly:

```
http://localhost:3000/api?user=pratik7230&theme=radical
```

## 4. Deploy

Deploy to [Vercel](https://vercel.com) (recommended — zero-config for Next.js):

```bash
npx vercel
```

Then add your `TOKEN` (and any `TOKEN2`, `TOKEN3`, ...) as environment variables in the Vercel
project settings. Any other Node.js host works too (Netlify, Render, a VPS with `next start`, etc.) —
just set the same environment variables there.

## 5. Embed in your GitHub README

Once deployed, add this to your `README.md` (swap in your deployed domain and GitHub username):

```markdown
[![GitHub Streak](https://your-deployment.vercel.app/api?user=YOUR_USERNAME)](https://your-deployment.vercel.app/api?user=YOUR_USERNAME)
```

The `/` page on your deployment will build this snippet for you with a live preview.

## Supported query parameters

These mirror the original project's parameters:

| Parameter | Description |
|---|---|
| `user` | GitHub username (required) |
| `theme` | Theme name, e.g. `dark`, `radical`, `transparent` (see `/` for the full list) |
| `hide_border` | `true` to hide the card border |
| `hide_total_contributions` | `true` to hide the total contributions column |
| `hide_current_streak` | `true` to hide the current streak column |
| `hide_longest_streak` | `true` to hide the longest streak column |
| `disable_animations` | `true` to disable the fade-in animations |
| `card_width` / `card_height` | Override card dimensions in px |
| `border_radius` | Corner radius in px |
| `short_numbers` | `true` to format large numbers as `1.2K`, etc. |
| `exclude_days` | Comma-separated days to exclude from streak calc, e.g. `Sat,Sun` |
| `mode` | `daily` (default) or `weekly` |
| `year` | Override the starting year for contribution history |
| `background`, `ring`, `fire`, `currStreakNum`, `sideNums`, `currStreakLabel`, `sideLabels`, `dates`, `excludeDaysLabel`, `stroke`, `border` | Override individual theme colors (hex, no `#`, or a CSS color name) |
| `type` | `svg` (default) or `json` for raw stats data |

## What's different from the original PHP project

- **No PNG export** — the original shells out to Inkscape to rasterize SVG→PNG, which doesn't fit a
  typical Next.js/serverless deployment. GitHub renders SVG directly in markdown, so this isn't needed
  for the primary use case.
- **English labels only** — the original ships translations for 40+ locales; only date formatting
  respects the `locale` param here (via `Intl`), the text labels ("Total Contributions", etc.) are
  English-only.
- Everything else (streak calculation, theming, token rotation, gradient backgrounds, excluded days,
  weekly mode) is a faithful port.

## Project structure

```
src/
  app/
    page.tsx        # customizer/demo page
    api/route.ts     # GET /api — the SVG card endpoint
  lib/
    github.ts        # GitHub GraphQL client + token pool
    stats.ts          # streak calculation (daily & weekly)
    theme.ts           # theme resolution + custom colors/gradients
    card.ts             # SVG card generation
    themes.json          # 166 ported themes
    css-colors.json       # valid CSS color names for custom theming
```
