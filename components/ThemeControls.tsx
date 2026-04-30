"use client";

import { useEffect, useState } from "react";

const accents = [
  { name: "Zinc", value: "240 5.9% 10%" },
  { name: "Rose", value: "346 77% 49%" },
  { name: "Teal", value: "173 80% 36%" },
  { name: "Violet", value: "262 83% 58%" },
];

export function ThemeControls() {
  // Keep first render deterministic for SSR/CSR hydration parity.
  const [dark, setDark] = useState(false);
  const [accent, setAccent] = useState(accents[0].value);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    window.localStorage.setItem("theme", dark ? "dark" : "light");
  }, [dark]);

  useEffect(() => {
    document.documentElement.style.setProperty("--accent", accent);
    window.localStorage.setItem("accent", accent);
  }, [accent]);

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={() => setDark((v) => !v)}
        className="rounded border border-zinc-300 px-2 py-1 text-xs dark:border-zinc-700"
      >
        {dark ? "Light" : "Dark"}
      </button>
      <select
        value={accent}
        onChange={(e) => setAccent(e.target.value)}
        className="rounded border border-zinc-300 bg-white px-2 py-1 text-xs dark:border-zinc-700 dark:bg-zinc-900"
      >
        {accents.map((a) => (
          <option key={a.value} value={a.value}>
            {a.name}
          </option>
        ))}
      </select>
    </div>
  );
}
