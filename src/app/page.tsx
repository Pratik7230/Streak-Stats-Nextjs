"use client";

import { useEffect, useMemo, useState } from "react";
import themesJson from "@/lib/themes.json";

const THEME_NAMES = Object.keys(themesJson).sort();

export default function Home() {
  const [user, setUser] = useState("pratik7230");
  const [theme, setTheme] = useState("default");
  const [hideBorder, setHideBorder] = useState(false);
  const [hideTotal, setHideTotal] = useState(false);
  const [hideCurrent, setHideCurrent] = useState(false);
  const [hideLongest, setHideLongest] = useState(false);
  const [disableAnimations, setDisableAnimations] = useState(false);
  const [mode, setMode] = useState<"daily" | "weekly">("daily");
  const [copied, setCopied] = useState(false);

  const params = useMemo(() => {
    const p = new URLSearchParams();
    p.set("user", user || "pratik7230");
    if (theme !== "default") p.set("theme", theme);
    if (hideBorder) p.set("hide_border", "true");
    if (hideTotal) p.set("hide_total_contributions", "true");
    if (hideCurrent) p.set("hide_current_streak", "true");
    if (hideLongest) p.set("hide_longest_streak", "true");
    if (disableAnimations) p.set("disable_animations", "true");
    if (mode === "weekly") p.set("mode", "weekly");
    return p;
  }, [user, theme, hideBorder, hideTotal, hideCurrent, hideLongest, disableAnimations, mode]);

  const query = params.toString();
  const [origin, setOrigin] = useState("https://your-deployment.vercel.app");
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time sync with window.location on mount
    setOrigin(window.location.origin);
  }, []);

  const imageUrl = `/api?${query}`;
  const fullUrl = `${origin}/api?${query}`;
  const markdown = `[![GitHub Streak](${fullUrl})](${fullUrl})`;

  function copyMarkdown() {
    navigator.clipboard.writeText(markdown);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100 px-6 py-12">
      <div className="mx-auto max-w-3xl space-y-8">
        <header className="space-y-2">
          <h1 className="text-2xl font-semibold">GitHub Readme Streak Stats</h1>
          <p className="text-neutral-400 text-sm">
            Generate a streak-stats SVG card for your GitHub profile README. Fill in the options
            below, then copy the markdown snippet into your <code className="bg-neutral-800 px-1 rounded">.md</code> file.
          </p>
        </header>

        <div className="rounded-lg border border-neutral-800 bg-neutral-900 p-6 flex items-center justify-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={imageUrl} alt="streak stats preview" className="max-w-full" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="space-y-1 block">
            <span className="text-sm text-neutral-400">GitHub username</span>
            <input
              value={user}
              onChange={(e) => setUser(e.target.value.trim())}
              className="w-full rounded-md bg-neutral-900 border border-neutral-700 px-3 py-2 text-sm"
              placeholder="pratik7230"
            />
          </label>

          <label className="space-y-1 block">
            <span className="text-sm text-neutral-400">Theme</span>
            <select
              value={theme}
              onChange={(e) => setTheme(e.target.value)}
              className="w-full rounded-md bg-neutral-900 border border-neutral-700 px-3 py-2 text-sm"
            >
              {THEME_NAMES.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1 block">
            <span className="text-sm text-neutral-400">Mode</span>
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value as "daily" | "weekly")}
              className="w-full rounded-md bg-neutral-900 border border-neutral-700 px-3 py-2 text-sm"
            >
              <option value="daily">Daily streak</option>
              <option value="weekly">Weekly streak</option>
            </select>
          </label>

          <div className="space-y-2">
            <span className="text-sm text-neutral-400 block">Options</span>
            <div className="flex flex-col gap-1 text-sm">
              <Checkbox label="Hide border" checked={hideBorder} onChange={setHideBorder} />
              <Checkbox label="Hide total contributions" checked={hideTotal} onChange={setHideTotal} />
              <Checkbox label="Hide current streak" checked={hideCurrent} onChange={setHideCurrent} />
              <Checkbox label="Hide longest streak" checked={hideLongest} onChange={setHideLongest} />
              <Checkbox
                label="Disable animations"
                checked={disableAnimations}
                onChange={setDisableAnimations}
              />
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <span className="text-sm text-neutral-400">Markdown for your README</span>
          <div className="flex gap-2">
            <textarea
              readOnly
              value={markdown}
              rows={2}
              className="flex-1 rounded-md bg-neutral-900 border border-neutral-700 px-3 py-2 text-xs font-mono"
            />
            <button
              onClick={copyMarkdown}
              className="rounded-md bg-orange-600 hover:bg-orange-500 px-4 py-2 text-sm font-medium shrink-0"
            >
              {copied ? "Copied!" : "Copy"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Checkbox({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex items-center gap-2 cursor-pointer">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  );
}
