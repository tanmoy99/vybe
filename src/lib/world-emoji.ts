/** One emoji per interest world (interest_categories.world_name), so people are recognisable at a glance. */
export const WORLD_EMOJI: Record<string, string> = {
  "Cinema Planet": "🎬",
  "Music Galaxy": "🎧",
  "Road Trip Island": "🚗",
  "Food Street": "🍜",
  "Gaming Dimension": "🎮",
  "Deep Talks Lounge": "💬",
  "Culture Circle": "🪔",
  "Tech Universe": "💻",
  "Story Library": "📚",
  "Active Coast": "🥾",
  Stadium: "⚽",
  Studio: "🎨",
  "Pet Park": "🐾",
};

/** The emoji for someone's strongest visible interest, or null if we know nothing about them. */
export function personEmoji(p: { shared?: { world: string; love?: boolean }[]; highlights?: { world: string }[] }) {
  const loved = p.shared?.find((s) => s.love && WORLD_EMOJI[s.world]);
  const world = loved?.world ?? p.shared?.find((s) => WORLD_EMOJI[s.world])?.world ?? p.highlights?.find((h) => WORLD_EMOJI[h.world])?.world;
  return world ? WORLD_EMOJI[world] : null;
}
