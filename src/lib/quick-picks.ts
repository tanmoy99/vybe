/**
 * The tap-to-pick interests shown during onboarding. Each maps to a real VYBE DNA option
 * (category / subcategory / option slug), so picks feed Radar and matching straight away.
 * Only multi-choice subcategories are used, so any combination is valid.
 */
export const QUICK_PICK_GROUPS = [
  {
    title: "Adventures",
    picks: [
      { emoji: "🚗", label: "Night drives", path: "road-trips/trip-types/spontaneous-night-drives" },
      { emoji: "🌊", label: "Coastal drives", path: "road-trips/trip-types/coastal-drives" },
      { emoji: "🥾", label: "Hiking", path: "active/activities/hiking" },
      { emoji: "🏕️", label: "Camping", path: "road-trips/trip-types/camping" },
      { emoji: "🌅", label: "Sunrise chasing", path: "road-trips/trip-types/sunrise-drives" },
      { emoji: "🏖️", label: "Beach days", path: "active/activities/beach-days" },
    ],
  },
  {
    title: "Food",
    picks: [
      { emoji: "🍛", label: "Indian", path: "food/cuisines/indian" },
      { emoji: "🐟", label: "Bengali", path: "food/cuisines/bengali" },
      { emoji: "🍜", label: "Japanese", path: "food/cuisines/japanese" },
      { emoji: "🥘", label: "Korean", path: "food/cuisines/korean" },
      { emoji: "🌮", label: "Street food", path: "food/food-scene/street-food" },
      { emoji: "☕", label: "Café hopping", path: "food/food-scene/cafe-culture" },
      { emoji: "🍰", label: "Dessert hunting", path: "food/food-scene/dessert-hunting" },
    ],
  },
  {
    title: "Screens",
    picks: [
      { emoji: "💃", label: "Bollywood", path: "cinema/film-industries/bollywood" },
      { emoji: "🇰🇷", label: "K-dramas", path: "cinema/film-industries/korean-films-k-dramas" },
      { emoji: "🎌", label: "Anime", path: "cinema/film-industries/japanese-anime" },
      { emoji: "🔪", label: "Thrillers", path: "cinema/genres/psychological-thriller" },
      { emoji: "👻", label: "Horror", path: "cinema/genres/horror" },
      { emoji: "😂", label: "Comedy", path: "cinema/genres/comedy" },
    ],
  },
  {
    title: "Games",
    picks: [
      { emoji: "🎯", label: "Valorant", path: "gaming/games/valorant" },
      { emoji: "⚽", label: "EA FC", path: "gaming/games/ea-fc" },
      { emoji: "⛏️", label: "Minecraft", path: "gaming/games/minecraft" },
      { emoji: "🤝", label: "Co-op games", path: "gaming/genres/co-op" },
      { emoji: "♟️", label: "Strategy", path: "gaming/genres/strategy" },
    ],
  },
  {
    title: "Music",
    picks: [
      { emoji: "🎶", label: "Bollywood music", path: "music/genres/bollywood" },
      { emoji: "💜", label: "K-pop", path: "music/genres/k-pop" },
      { emoji: "🎤", label: "Hip-hop", path: "music/genres/hip-hop" },
      { emoji: "🎸", label: "Rock", path: "music/genres/rock" },
      { emoji: "🎧", label: "Lo-fi", path: "music/genres/lo-fi" },
    ],
  },
  {
    title: "Moves",
    picks: [
      { emoji: "🏏", label: "Cricket", path: "sports/sports/cricket" },
      { emoji: "⚽", label: "Football", path: "sports/sports/football" },
      { emoji: "🏎️", label: "Formula 1", path: "sports/sports/formula-1" },
      { emoji: "🏋️", label: "Gym", path: "active/activities/gym" },
      { emoji: "🧘", label: "Yoga", path: "active/activities/yoga" },
    ],
  },
  {
    title: "Mind & more",
    picks: [
      { emoji: "🚀", label: "Space & science", path: "deep-talks/topics/space-science" },
      { emoji: "🧠", label: "Psychology", path: "deep-talks/topics/psychology" },
      { emoji: "🤖", label: "AI", path: "tech/topics/ai-machine-learning" },
      { emoji: "💡", label: "Startups", path: "tech/topics/startups-entrepreneurship" },
      { emoji: "📸", label: "Photography", path: "creative/creative-pursuits/photography" },
      { emoji: "📚", label: "Fantasy books", path: "books/what-you-read/fantasy" },
      { emoji: "🐶", label: "Dogs", path: "pets/favourite-animals/dogs" },
      { emoji: "🐱", label: "Cats", path: "pets/favourite-animals/cats" },
    ],
  },
] as const;

export const QUICK_PICK_PATHS: string[] = QUICK_PICK_GROUPS.flatMap((g) => g.picks.map((p) => p.path));

/** Languages most spoken in Sydney, offered as one-tap chips (codes from the languages table). */
export const COMMON_LANGUAGE_CODES = ["en", "bn", "hi", "ur", "ar", "zh", "yue", "vi", "ko", "ne", "pa", "ta", "fil", "es", "el", "it"];
