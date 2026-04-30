"use client";

import Link from "next/link";
import { useState } from "react";
import { ThemeControls } from "./ThemeControls";

const linkClass =
  "rounded px-2 py-2 text-sm font-medium text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950 active:bg-zinc-200 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-50 dark:active:bg-zinc-800";

export function AppNav() {
  const [open, setOpen] = useState(false);

  return (
    <header className="border-b border-zinc-200 bg-white/80 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/80">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-4 py-3 sm:gap-4">
        <Link
          href="/"
          className="text-sm font-semibold tracking-tight text-zinc-950 dark:text-zinc-50"
          onClick={() => setOpen(false)}
        >
          Aesthetic Manager
        </Link>
        <div className="flex items-center gap-2">
          <ThemeControls />
          <button
            type="button"
            className="rounded border border-zinc-300 px-3 py-1.5 text-sm font-medium text-zinc-700 dark:border-zinc-700 dark:text-zinc-200 sm:hidden"
            aria-expanded={open}
            aria-controls="mobile-nav"
            onClick={() => setOpen((v) => !v)}
          >
            Menu
          </button>
          <nav className="hidden items-center gap-2 sm:flex">
            <Link href="/" className={linkClass}>
              Dashboard
            </Link>
            <Link href="/create" className={linkClass}>
              Create
            </Link>
            <Link href="/templates" className={linkClass}>
              Templates
            </Link>
          </nav>
        </div>
      </div>
      {open && (
        <nav
          id="mobile-nav"
          className="mx-auto flex max-w-5xl flex-col gap-1 px-4 pb-3 sm:hidden"
        >
          <Link href="/" className={linkClass} onClick={() => setOpen(false)}>
            Dashboard
          </Link>
          <Link href="/create" className={linkClass} onClick={() => setOpen(false)}>
            Create
          </Link>
          <Link href="/templates" className={linkClass} onClick={() => setOpen(false)}>
            Templates
          </Link>
        </nav>
      )}
    </header>
  );
}
