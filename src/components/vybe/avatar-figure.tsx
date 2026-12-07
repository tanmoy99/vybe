import { useId } from "react";
import { BACKGROUNDS, HAIR_COLORS, SKIN_TONES, TOP_COLORS, type Avatar } from "@/lib/avatar";
import { cn } from "@/lib/utils";

/** Mix a hex colour towards black (amount < 0) or white (amount > 0). */
function shade(hex: string, amount: number) {
  const n = parseInt(hex.slice(1), 16);
  const mix = (c: number) => Math.round(amount < 0 ? c * (1 + amount) : c + (255 - c) * amount);
  const r = mix((n >> 16) & 255);
  const g = mix((n >> 8) & 255);
  const b = mix(n & 255);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0")}`;
}

// Face geometry (viewBox 120 x 120): head centred at (60, 56), 52 wide, 60 tall.
const LONG_BACK = "M28 50 C26 24 94 24 92 50 L96 104 C84 112 36 112 24 104 Z";
const BOB_BACK = "M28 50 C26 24 94 24 92 50 L93 84 C84 90 36 90 27 84 Z";
const HIJAB_BACK = "M22 62 C20 18 100 18 98 62 L104 120 L16 120 Z";

function HairBack({ a, color }: { a: Avatar; color: string }) {
  if (a.headwear === "hijab" || a.headwear === "turban") return null;
  switch (a.hair) {
    case "long":
    case "wavy":
      return <path d={LONG_BACK} fill={color} />;
    case "bob":
      return <path d={BOB_BACK} fill={color} />;
    case "afro":
      return <circle cx="60" cy="48" r="38" fill={color} />;
    case "ponytail":
      return <path d="M84 40 C100 44 102 70 92 88 C90 74 88 60 80 50 Z" fill={color} />;
    case "bun":
      return <circle cx="60" cy="18" r="11" fill={color} />;
    default:
      return null;
  }
}

function HairFront({ a, color }: { a: Avatar; color: string }) {
  if (a.headwear !== "none" && a.headwear !== "cap") {
    // Beanies, hijabs and turbans cover the hair line; a cap shows a little at the sides.
    return null;
  }
  const dark = shade(color, -0.25);
  switch (a.hair) {
    case "buzz":
      return <path d="M34 52 C33 30 46 24 60 24 C74 24 87 30 86 52 C82 40 72 33 60 33 C48 33 38 40 34 52 Z" fill={color} opacity="0.85" />;
    case "short":
      return <path d="M32 54 C29 29 44 20 60 20 C77 20 91 29 88 54 C85 43 81 38 75 35 C66 40 50 41 43 35 C38 40 34 46 32 54 Z" fill={color} />;
    case "side":
      return (
        <path d="M31 57 C27 28 45 18 62 19 C80 20 93 32 89 57 C87 45 84 39 79 35 C70 40 52 38 44 31 C38 38 33 47 31 57 Z" fill={color} />
      );
    case "curly":
      return (
        <g fill={color}>
          {[
            [36, 40, 9], [44, 30, 9], [54, 25, 9], [66, 25, 9], [76, 30, 9], [84, 40, 9], [32, 50, 6], [88, 50, 6],
          ].map(([cx, cy, r]) => (
            <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} />
          ))}
          <circle cx="50" cy="34" r="3" fill={dark} />
          <circle cx="70" cy="33" r="3" fill={dark} />
        </g>
      );
    case "afro":
      return <path d="M34 50 C34 34 46 30 60 30 C74 30 86 34 86 50 C80 42 70 39 60 39 C50 39 40 42 34 50 Z" fill={dark} opacity="0.35" />;
    case "wavy":
    case "long":
    case "bob":
      return (
        <path d="M31 60 C26 28 44 19 60 19 C77 19 94 28 89 60 C86 46 80 37 70 33 C64 41 50 44 40 38 C35 44 32 52 31 60 Z" fill={color} />
      );
    case "bun":
    case "ponytail":
      return <path d="M32 54 C29 30 44 22 60 22 C76 22 91 30 88 54 C83 40 72 33 60 33 C48 33 37 40 32 54 Z" fill={color} />;
    default:
      return null;
  }
}

function Headwear({ a }: { a: Avatar }) {
  const c = TOP_COLORS[a.headwearColor];
  const dark = shade(c, -0.22);
  switch (a.headwear) {
    case "cap":
      return (
        <g>
          <path d="M31 46 C31 20 89 20 89 46 Z" fill={c} />
          <path d="M56 42 H96 C101 42 101 50 96 50 H56 Z" fill={dark} />
          <circle cx="60" cy="23" r="2.5" fill={dark} />
        </g>
      );
    case "beanie":
      return (
        <g>
          <path d="M31 48 C30 14 90 14 89 48 Z" fill={c} />
          <rect x="29" y="40" width="62" height="11" rx="5.5" fill={dark} />
          <circle cx="60" cy="15" r="6" fill={dark} />
        </g>
      );
    case "hijab":
      // Front band framing the face (the drape is drawn behind the head).
      return <path d="M33 54 C32 26 88 26 87 54 C82 36 38 36 33 54 Z" fill={c} />;
    case "turban":
      return (
        <g>
          <path d="M29 50 C26 16 94 16 91 50 C84 42 72 38 60 38 C48 38 36 42 29 50 Z" fill={c} />
          <path d="M60 22 C70 30 80 36 88 44" stroke={dark} strokeWidth="2.2" fill="none" strokeLinecap="round" />
          <path d="M60 22 C50 30 40 36 32 44" stroke={dark} strokeWidth="2.2" fill="none" strokeLinecap="round" />
          <path d="M60 22 V37" stroke={dark} strokeWidth="2.2" strokeLinecap="round" />
        </g>
      );
    default:
      return null;
  }
}

function Eyes({ a }: { a: Avatar }) {
  const ink = "#1F1A2E";
  switch (a.eyes) {
    case "smile":
      return (
        <g stroke={ink} strokeWidth="2.4" fill="none" strokeLinecap="round">
          <path d="M46 60 Q50 55 54 60" />
          <path d="M66 60 Q70 55 74 60" />
        </g>
      );
    case "sleepy":
      return (
        <g stroke={ink} strokeWidth="2.4" fill="none" strokeLinecap="round">
          <path d="M46 59 Q50 62 54 59" />
          <path d="M66 59 Q70 62 74 59" />
        </g>
      );
    default:
      return (
        <g fill={ink}>
          <circle cx="50" cy="59" r="3" />
          <circle cx="70" cy="59" r="3" />
          <circle cx="51" cy="58" r="0.9" fill="#fff" />
          <circle cx="71" cy="58" r="0.9" fill="#fff" />
        </g>
      );
  }
}

function Brows({ a, color }: { a: Avatar; color: string }) {
  const w = a.brows === "bold" ? 3.4 : 2.2;
  const d =
    a.brows === "arched"
      ? ["M44 51 Q50 45 56 50", "M64 50 Q70 45 76 51"]
      : ["M44 51 Q50 48 56 50", "M64 50 Q70 48 76 51"];
  return (
    <g stroke={color} strokeWidth={w} fill="none" strokeLinecap="round">
      <path d={d[0]} />
      <path d={d[1]} />
    </g>
  );
}

function Mouth({ a }: { a: Avatar }) {
  switch (a.mouth) {
    case "grin":
      return (
        <g>
          <path d="M51 71 Q60 81 69 71 Z" fill="#5A2230" />
          <path d="M53 71.6 Q60 74 67 71.6 L66.4 73 Q60 75 53.6 73 Z" fill="#fff" />
        </g>
      );
    case "calm":
      return <path d="M54 74 Q60 76 66 74" stroke="#5A2230" strokeWidth="2.4" fill="none" strokeLinecap="round" />;
    default:
      return <path d="M52 72 Q60 79 68 72" stroke="#5A2230" strokeWidth="2.6" fill="none" strokeLinecap="round" />;
  }
}

function FacialHair({ a, color }: { a: Avatar; color: string }) {
  switch (a.facialHair) {
    case "stubble":
      return <path d="M35 64 C36 82 48 90 60 90 C72 90 84 82 85 64 C80 76 72 80 60 80 C48 80 40 76 35 64 Z" fill={color} opacity="0.25" />;
    case "beard":
      return (
        <path
          d="M34 60 C34 84 46 95 60 95 C74 95 86 84 86 60 C83 70 78 76 72 77 C68 70 52 70 48 77 C42 76 37 70 34 60 Z"
          fill={color}
        />
      );
    case "moustache":
      return <path d="M49 69 C53 64 58 66 60 68 C62 66 67 64 71 69 C66 70 62 70 60 69 C58 70 54 70 49 69 Z" fill={color} />;
    case "goatee":
      return (
        <g fill={color}>
          <path d="M50 69 C54 65 58 66 60 68 C62 66 66 65 70 69 C65 70 62 70 60 69 C58 70 55 70 50 69 Z" />
          <path d="M53 80 C55 88 65 88 67 80 C64 82 56 82 53 80 Z" />
        </g>
      );
    default:
      return null;
  }
}

function Glasses({ a }: { a: Avatar }) {
  const frame = "#1F1A2E";
  switch (a.glasses) {
    case "round":
      return (
        <g stroke={frame} strokeWidth="2" fill="#fff" fillOpacity="0.15">
          <circle cx="50" cy="59" r="7.5" />
          <circle cx="70" cy="59" r="7.5" />
          <path d="M57.5 59 Q60 57 62.5 59" fill="none" />
        </g>
      );
    case "square":
      return (
        <g stroke={frame} strokeWidth="2" fill="#fff" fillOpacity="0.15">
          <rect x="41" y="52.5" width="17" height="13" rx="3" />
          <rect x="62" y="52.5" width="17" height="13" rx="3" />
          <path d="M58 58 H62" fill="none" />
        </g>
      );
    case "sun":
      return (
        <g>
          <path d="M40 53 H58 V60 C58 66 42 66 41 60 Z" fill="#1F1A2E" />
          <path d="M62 53 H80 L79 60 C78 66 62 66 62 60 Z" fill="#1F1A2E" />
          <path d="M58 55 H62" stroke="#1F1A2E" strokeWidth="2" />
          <path d="M44 55.5 L49 55.5" stroke="#fff" strokeOpacity="0.5" strokeWidth="1.5" strokeLinecap="round" />
        </g>
      );
    default:
      return null;
  }
}

/** Draws a member's look-alike avatar. Decorative: callers provide the accessible name. */
export function AvatarFigure({ avatar: a, className }: { avatar: Avatar; className?: string }) {
  const id = useId();
  const skin = SKIN_TONES[a.skin];
  const skinShade = shade(skin, -0.12);
  const hair = HAIR_COLORS[a.hairColor];
  const browColor = a.hair === "none" || a.headwear === "hijab" ? shade(skin, -0.55) : shade(hair, -0.1);
  const top = TOP_COLORS[a.top];

  return (
    <svg viewBox="0 0 120 120" aria-hidden="true" className={cn("size-12", className)}>
      <defs>
        <clipPath id={`${id}-c`}>
          <circle cx="60" cy="60" r="60" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id}-c)`}>
        <rect width="120" height="120" fill={BACKGROUNDS[a.bg]} />
        {a.headwear === "hijab" && <path d={HIJAB_BACK} fill={TOP_COLORS[a.headwearColor]} />}
        <HairBack a={a} color={hair} />

        {/* Shoulders and neck */}
        <path d="M14 120 C16 100 34 92 60 92 C86 92 104 100 106 120 Z" fill={top} />
        <path d="M50 78 H70 V94 C66 99 54 99 50 94 Z" fill={skinShade} />
        {a.headwear === "hijab" && <path d="M30 96 C40 88 80 88 90 96 L92 104 C80 98 40 98 28 104 Z" fill={shade(TOP_COLORS[a.headwearColor], -0.15)} />}

        {/* Ears and head */}
        {a.headwear !== "hijab" && (
          <>
            <ellipse cx="33.5" cy="60" rx="5" ry="7" fill={skinShade} />
            <ellipse cx="86.5" cy="60" rx="5" ry="7" fill={skinShade} />
          </>
        )}
        <ellipse cx="60" cy="56" rx="26" ry="30" fill={skin} />
        <ellipse cx="45" cy="68" rx="5" ry="3" fill="#F28B9B" opacity="0.25" />
        <ellipse cx="75" cy="68" rx="5" ry="3" fill="#F28B9B" opacity="0.25" />

        <HairFront a={a} color={hair} />
        <Brows a={a} color={browColor} />
        <Eyes a={a} />
        <path d="M60 62 Q58 67 60 68" stroke={skinShade} strokeWidth="2" fill="none" strokeLinecap="round" />
        <FacialHair a={a} color={shade(hair, -0.05)} />
        <Mouth a={a} />

        {a.extra === "bindi" && <circle cx="60" cy="47" r="1.8" fill="#C0392B" />}
        {a.extra === "freckles" && (
          <g fill={shade(skin, -0.35)}>
            {[[44, 65], [47, 67], [42, 68], [76, 65], [73, 67], [78, 68]].map(([cx, cy]) => (
              <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="0.9" />
            ))}
          </g>
        )}
        {a.extra === "earrings" && a.headwear !== "hijab" && (
          <g fill="#E8C35B">
            <circle cx="33.5" cy="69" r="2.2" />
            <circle cx="86.5" cy="69" r="2.2" />
          </g>
        )}

        <Glasses a={a} />
        <Headwear a={a} />
      </g>
    </svg>
  );
}
