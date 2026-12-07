"use client";

import { PersonAvatar, type Face } from "@/components/vybe/person-avatar";
import { TIER_LABEL } from "@/lib/matching/explain";
import { hueFor } from "@/lib/person-hue";
import { personEmoji } from "@/lib/world-emoji";

type Node = {
  id: string;
  nickname: string;
  age: number;
  tier: number;
  wavelength: number;
  shared: { world: string; love: boolean }[];
  highlights: { world: string }[];
  face: Face | null;
};

/** Someone who has a photo you can see, or a built avatar. */
const hasLook = (f: Face | null) => Boolean(f && (f.photoUrl || f.avatar));

const BUBBLE: Record<string, string> = {
  violet: "from-[#c4adff] to-[#6a4fd6] ring-[#b89bff]/60",
  indigo: "from-[#aebfff] to-[#4058d0] ring-[#9db0ff]/60",
  blush: "from-[#ffd0ec] to-[#c2609f] ring-[#ffc6e8]/60",
};

// Rings are proximity tiers, not distances. Angles are spread evenly per ring.
const RING_FOR_TIER: Record<number, number> = { 2: 0, 3: 1, 4: 2, 5: 2 };
const RADII = [0.22, 0.34, 0.46];
const MAX_PER_RING = [6, 9, 12];

/**
 * Interactive Orbit. Nodes are real buttons (keyboard + screen reader
 * friendly) and stay still so they're easy to tap; the list view is the
 * fully accessible equivalent.
 */
export function RadarOrbit({ people, onSelect, center }: { people: Node[]; onSelect: (id: string) => void; center: React.ReactNode }) {
  const rings: Node[][] = [[], [], []];
  for (const p of people) {
    const r = RING_FOR_TIER[p.tier] ?? 2;
    if (rings[r].length < MAX_PER_RING[r]) rings[r].push(p);
  }

  return (
    <div className="relative mx-auto aspect-square w-full max-w-[560px]">
      <svg viewBox="0 0 100 100" className="absolute inset-0 size-full" aria-hidden="true">
        <defs>
          <radialGradient id="radar-glow">
            <stop offset="0" stopColor="var(--vybe-violet)" stopOpacity="0.3" />
            <stop offset="1" stopColor="var(--vybe-violet)" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="50" cy="50" r="20" fill="url(#radar-glow)" />
        {RADII.map((r, i) => (
          <circle key={r} cx="50" cy="50" r={r * 100} fill="none" stroke="var(--ink)" strokeOpacity={0.1 - i * 0.025} strokeWidth="0.25" />
        ))}
        {rings.flatMap((ring, ri) =>
          ring.map((p, i) => {
            const a = ((i / ring.length) * 360 + ri * 23) * (Math.PI / 180);
            const hue = hueFor(p.id);
            return (
              <line
                key={`l-${p.id}`}
                x1="50"
                y1="50"
                x2={50 + RADII[ri] * 100 * Math.cos(a)}
                y2={50 + RADII[ri] * 100 * Math.sin(a)}
                stroke={`var(--vybe-${hue})`}
                strokeOpacity={0.12 + p.wavelength * 0.08}
                strokeWidth="0.25"
              />
            );
          }),
        )}
      </svg>

      {/* No labels on the inner rings: they would cover names. The caption under the orbit explains the rings. */}

      <ul aria-label="People in your orbit">
        {rings.flatMap((ring, ri) =>
          ring.map((p, i) => {
            const a = ((i / ring.length) * 360 + ri * 23) * (Math.PI / 180);
            const size = 11 + p.wavelength * 1.2 - ri * 0.6;
            const emoji = personEmoji(p);
            return (
              <li
                key={p.id}
                className="absolute -translate-x-1/2 -translate-y-1/2"
                style={{ left: `${50 + RADII[ri] * 100 * Math.cos(a)}%`, top: `${50 + RADII[ri] * 100 * Math.sin(a)}%`, width: `${size}%` }}
              >
                <button
                  type="button"
                  onClick={() => onSelect(p.id)}
                  className="group block w-full rounded-full outline-none transition-transform duration-200 ease-out hover:scale-110 focus-visible:scale-110 active:scale-95"
                  aria-label={`${p.nickname}, ${p.age}, ${TIER_LABEL[p.tier]}`}
                >
                  <span
                    className={`relative flex aspect-square w-full items-center justify-center rounded-full bg-gradient-to-br shadow-lg ring-2 ring-offset-2 ring-offset-background ${BUBBLE[hueFor(p.id)]} group-focus-visible:ring-white`}
                  >
                    {hasLook(p.face) ? (
                      <>
                        <PersonAvatar id={p.id} face={p.face} className="size-full" />
                        {emoji && (
                          <span className="absolute -right-1 -bottom-1 flex size-[42%] items-center justify-center rounded-full bg-background text-[min(3.2vw,15px)] leading-none shadow ring-1 ring-ink/10">
                            {emoji}
                          </span>
                        )}
                      </>
                    ) : emoji ? (
                      <span className="text-[min(5.5vw,26px)] leading-none drop-shadow-sm">{emoji}</span>
                    ) : (
                      <span className="font-heading text-[min(5vw,22px)] font-semibold text-white">{p.nickname.charAt(0).toUpperCase()}</span>
                    )}
                  </span>
                  <span className="pointer-events-none absolute top-full left-1/2 mt-1.5 flex max-w-[24vw] -translate-x-1/2 flex-col items-center leading-tight sm:max-w-32">
                    <span className="w-full truncate text-center text-[11px] font-semibold text-foreground sm:text-xs">{p.nickname}</span>
                    <span className="text-[10px] text-muted-foreground">{p.age}</span>
                  </span>
                </button>
              </li>
            );
          }),
        )}
      </ul>

      <div className="absolute top-1/2 left-1/2 w-[18%] -translate-x-1/2 -translate-y-1/2">{center}</div>
    </div>
  );
}
