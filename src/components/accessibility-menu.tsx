"use client";

// Accessibility menu (bottom-left, the wheelchair symbol). Same tools as the
// Social Scholars, My Social Corner and Social Academics sites: profiles turn on groups of
// settings; each setting is remembered on this device (siior-access-*) and
// applied as a data attribute on <html> (styles in globals.css). Built
// in-house: no third-party widget scripts, so nothing tracks visitors. The
// reading guide and mask follow the pointer via the --reader-y variable.
//
// Layering: z-[55] sits above the sticky header (z-index 50) but below the cookie
// banner (z-index 80), so the banner's buttons are never covered on first visit.

import Link from "next/link";
import { useEffect, useState } from "react";

type Setting =
  | "largeText"
  | "dyslexic"
  | "lineSpacing"
  | "letterSpacing"
  | "boldText"
  | "contrast"
  | "underline"
  | "reduceMotion"
  | "readingGuide"
  | "readingMask";

const SETTINGS: { key: Setting; label: string }[] = [
  { key: "largeText", label: "Bigger text" },
  { key: "dyslexic", label: "Readable font" },
  { key: "lineSpacing", label: "Line spacing" },
  { key: "letterSpacing", label: "Letter spacing" },
  { key: "boldText", label: "Bold text" },
  { key: "contrast", label: "High contrast" },
  { key: "underline", label: "Highlight links" },
  { key: "reduceMotion", label: "Reduce motion" },
  { key: "readingGuide", label: "Reading guide" },
  { key: "readingMask", label: "Reading mask" },
];

const PROFILES: { id: string; label: string; turns: Setting[] }[] = [
  { id: "reader", label: "Reader", turns: ["largeText", "lineSpacing", "readingGuide"] },
  { id: "seizure", label: "Seizure Safe", turns: ["reduceMotion"] },
  { id: "adhd", label: "ADHD Friendly", turns: ["readingMask", "underline"] },
  { id: "cognitive", label: "Cognitive", turns: ["largeText", "lineSpacing", "letterSpacing"] },
  { id: "visual", label: "Visually Impaired", turns: ["largeText", "contrast", "underline", "boldText"] },
];

type State = Partial<Record<Setting, boolean>>;

const attr = (k: Setting) => `data-${k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`;

function apply(k: Setting, v: boolean) {
  document.documentElement.setAttribute(attr(k), String(v));
  try {
    localStorage.setItem(`siior-access-${k}`, String(v));
  } catch {
    /* private mode */
  }
}

function readSaved(): State {
  const init: State = {};
  SETTINGS.forEach(({ key }) => {
    let v = false;
    try {
      v = localStorage.getItem(`siior-access-${key}`) === "true";
    } catch {
      /* ignore */
    }
    init[key] = v;
    apply(key, v);
  });
  return init;
}

export function AccessibilityMenu() {
  const [open, setOpen] = useState(false);
  const [on, setOn] = useState<State>({});

  useEffect(() => {
    setOn(readSaved());
  }, []);

  useEffect(() => {
    const follow = (e: PointerEvent) =>
      document.documentElement.style.setProperty("--reader-y", `${e.clientY}px`);
    if (on.readingGuide || on.readingMask) window.addEventListener("pointermove", follow);
    return () => window.removeEventListener("pointermove", follow);
  }, [on.readingGuide, on.readingMask]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const toggle = (k: Setting) =>
    setOn((cur) => {
      const v = !cur[k];
      apply(k, v);
      return { ...cur, [k]: v };
    });
  const profile = (turns: Setting[]) =>
    setOn((cur) => {
      const n = { ...cur };
      turns.forEach((k) => {
        n[k] = true;
        apply(k, true);
      });
      return n;
    });
  const reset = () => {
    const n: State = {};
    SETTINGS.forEach(({ key }) => {
      n[key] = false;
      apply(key, false);
    });
    setOn(n);
  };

  return (
    <div className="fixed bottom-4 left-4 z-[55] print:hidden sm:bottom-6 sm:left-6">
      {on.readingGuide && <div className="siior-reading-guide" aria-hidden />}
      {on.readingMask && <div className="siior-reading-mask" aria-hidden />}
      {open && (
        <div
          role="dialog"
          aria-label="Accessibility options"
          className="absolute bottom-16 left-0 grid max-h-[min(680px,calc(100dvh-100px))] w-[min(390px,calc(100vw-32px))] gap-4 overflow-auto rounded-2xl border border-[var(--line)] bg-white p-5 text-[var(--ink)] shadow-[0_18px_50px_rgba(6,42,86,.18)]"
        >
          <div className="flex items-start justify-between">
            <div>
              <p className="text-lg font-semibold">Accessibility</p>
              <p className="text-sm text-[var(--muted)]">Choose a profile or individual tools</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close accessibility options"
              className="rounded-full p-1 text-[var(--muted)] hover:text-[var(--ink)]"
            >
              ✕
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {PROFILES.map((p) => (
              <button
                type="button"
                key={p.id}
                onClick={() => profile(p.turns)}
                className="min-h-[46px] rounded-md border border-[var(--line)] bg-[var(--paper)] px-2 py-2 text-[14px] font-medium hover:border-[var(--ink)]"
              >
                {p.label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2">
            {SETTINGS.map(({ key, label }) => (
              <button
                type="button"
                key={key}
                onClick={() => toggle(key)}
                aria-pressed={on[key] ?? false}
                className={`flex items-center justify-between gap-2 rounded-md border px-3 py-2.5 text-left text-[14px] transition ${
                  on[key]
                    ? "border-[var(--navy)] bg-[var(--navy)] text-white"
                    : "border-[var(--line)] bg-white hover:border-[var(--ink)]"
                }`}
              >
                <span>{label}</span>
                <span className={`text-xs ${on[key] ? "text-white" : "text-[var(--muted)]"}`} aria-hidden>
                  {on[key] ? "On" : "Off"}
                </span>
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-2 border-t border-[var(--line)] pt-3 text-[13px]">
            <button type="button" onClick={reset} className="underline underline-offset-2">
              Reset settings
            </button>
            <Link href="/legal/accessibility" className="underline underline-offset-2">
              Accessibility statement
            </Link>
            <a href="mailto:studio@siior3d.com?subject=Accessibility" className="underline underline-offset-2">
              Report a problem
            </a>
          </div>
        </div>
      )}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label="Open accessibility options"
        title="Accessibility"
        className="grid h-[52px] w-[52px] place-items-center rounded-full bg-[var(--navy)] text-white shadow-[0_8px_24px_rgba(7,27,50,.3)] ring-2 ring-white transition hover:scale-105 hover:bg-[var(--blue)]"
      >
        {/* International Symbol of Access */}
        <svg viewBox="0 0 24 24" className="h-7 w-7" fill="currentColor" aria-hidden>
          <circle cx="11" cy="3.6" r="1.9" />
          <path d="M10.2 6.6a1.1 1.1 0 0 1 2.1-.4l.6 3.1h3.6a1 1 0 0 1 0 2h-3.2l.3 1.5h3.6c.5 0 .9.3 1 .8l1.3 4.4.9-.3a1 1 0 1 1 .6 1.9l-1.8.6a1 1 0 0 1-1.3-.7l-1.3-4.7h-3.9a1 1 0 0 1-1-.8z" />
          <path d="M8.2 9.7a1 1 0 0 1 .4 1.9 4.6 4.6 0 1 0 6 5.9 1 1 0 1 1 1.9.6A6.6 6.6 0 1 1 8.2 9.7z" />
        </svg>
      </button>
    </div>
  );
}
