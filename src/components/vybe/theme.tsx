"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";
import { THEME_KEY as KEY } from "./theme-script";

export type ThemeChoice = "system" | "light" | "dark";

function readChoice(): ThemeChoice {
  try {
    const c = localStorage.getItem(KEY);
    return c === "light" || c === "dark" ? c : "system";
  } catch {
    return "system";
  }
}

function apply(choice: ThemeChoice, animate: boolean) {
  const root = document.documentElement;
  const dark = choice === "dark" || (choice === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  if (animate) {
    root.classList.add("theme-switching");
    window.setTimeout(() => root.classList.remove("theme-switching"), 300);
  }
  root.classList.toggle("dark", dark);
}

const OPTIONS: { value: ThemeChoice; label: string; icon: typeof Sun }[] = [
  { value: "system", label: "Auto", icon: Monitor },
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
];

const subscribe = () => () => {};

/** Apple-style segmented control: Auto (follows the phone), Light, Dark. Remembered on this device. */
export function ThemeToggle({ className }: { className?: string }) {
  const hydrated = useSyncExternalStore(subscribe, () => true, () => false);
  const [choice, setChoice] = useState<ThemeChoice | null>(null);
  const current = choice ?? (hydrated ? readChoice() : "system");

  // While on Auto, follow the system when it changes (e.g. at sunset).
  useEffect(() => {
    if (current !== "system") return;
    const mq = matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => apply("system", true);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [current]);

  function choose(next: ThemeChoice) {
    setChoice(next);
    try {
      if (next === "system") localStorage.removeItem(KEY);
      else localStorage.setItem(KEY, next);
    } catch {
      /* private mode: still switch for this visit */
    }
    apply(next, true);
  }

  return (
    <div role="radiogroup" aria-label="Appearance" className={cn("inline-flex w-full rounded-xl bg-ink/[0.06] p-1", className)}>
      {OPTIONS.map(({ value, label, icon: Icon }) => {
        const on = current === value;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => choose(value)}
            className={cn(
              "flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-lg text-sm font-medium transition-all",
              on ? "bg-background text-foreground shadow-sm dark:bg-ink/15" : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Icon className="size-4" aria-hidden="true" />
            {label}
          </button>
        );
      })}
    </div>
  );
}

/** One-tap sun/moon button for headers: flips between light and dark (and remembers it). */
export function ThemeQuickToggle({ className }: { className?: string }) {
  const hydrated = useSyncExternalStore(subscribe, () => true, () => false);
  const [, force] = useState(0);
  const isDark = hydrated && document.documentElement.classList.contains("dark");

  function flip() {
    const next: ThemeChoice = document.documentElement.classList.contains("dark") ? "light" : "dark";
    try {
      localStorage.setItem(KEY, next);
    } catch {
      /* private mode: still switch for this visit */
    }
    apply(next, true);
    force((n) => n + 1);
  }

  return (
    <button
      type="button"
      onClick={flip}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      className={cn("relative flex size-10 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:text-foreground", className)}
    >
      <Sun className={cn("absolute size-5 transition-all duration-300", isDark ? "scale-100 rotate-0 opacity-100" : "scale-50 -rotate-90 opacity-0")} aria-hidden="true" />
      <Moon className={cn("absolute size-5 transition-all duration-300", isDark ? "scale-50 rotate-90 opacity-0" : "scale-100 rotate-0 opacity-100")} aria-hidden="true" />
    </button>
  );
}
