export type BudgetTier = "budget" | "mid" | "premium";
export type Season = "dry" | "wet";

export type DssInput = {
  budgetPerDayKES: number;
  days: number;
  month: number; // 1..12
  interests: string[]; // list of atoms as strings
  style?: string | null; // optional
};

export type ItineraryItem = {
  day: number;
  location: string;
  activity: string;
};

export type DestinationRecommendation = {
  id: string;
  name: string;
  score: number;
  reasons: Array<unknown>;
  matchedInterests: string[];
};

export type DssResult = {
  ok: true;
  inputs: DssInput;
  season: Season;
  budgetTier: BudgetTier;
  recommendedDestinations: DestinationRecommendation[];
  itinerary: ItineraryItem[];
  estimatedBudgetKES: number;
};

type DestDef = {
  id: string;
  name: string;
  styleTags: string[];
  interestTags: string[];
  bestSeasons: Season[];
  minDays: number;
  maxDays: number;
  costMultiplierByTier: Record<BudgetTier, number>;
  itineraryTemplate: Array<{ location: string; activity: string }>;
};

// Keep a hardcoded copy of the dataset (destinations/templates) as a fallback.
// The UI will call Prolog via API for accuracy, so these are mainly for local development.
const HARDCODED_DESTS: DestDef[] = [
  {
    id: "nairobi",
    name: "Nairobi",
    styleTags: ["city", "culture", "wildlife"],
    interestTags: ["culture", "wildlife", "photography"],
    bestSeasons: ["dry"],
    minDays: 1,
    maxDays: 3,
    costMultiplierByTier: { budget: 0.8, mid: 1.0, premium: 1.4 },
    itineraryTemplate: [
      { location: "Nairobi City", activity: "City highlights + local markets" },
      {
        location: "Nairobi National Park",
        activity: "Morning wildlife drive and photo stops",
      },
      { location: "Karen / Giraffe area", activity: "Cultural visit and relaxed evening" },
    ],
  },
  {
    id: "masai_mara",
    name: "Maasai Mara",
    styleTags: ["wildlife", "adventure", "safari"],
    interestTags: ["wildlife", "photography", "adventure"],
    bestSeasons: ["dry"],
    minDays: 3,
    maxDays: 6,
    costMultiplierByTier: { budget: 1.6, mid: 2.0, premium: 2.8 },
    itineraryTemplate: [
      { location: "Maasai Mara", activity: "Arrival + sunset game drive" },
      {
        location: "Maasai Mara",
        activity: "Full day game drive (wildlife + photography)",
      },
      {
        location: "Maasai Mara",
        activity: "Cultural encounter and guided walk (optional)",
      },
      { location: "Maasai Mara", activity: "Morning game drive + campfire night" },
    ],
  },
  {
    id: "amboseli",
    name: "Amboseli",
    styleTags: ["wildlife", "safari"],
    interestTags: ["wildlife", "photography"],
    bestSeasons: ["dry"],
    minDays: 2,
    maxDays: 5,
    costMultiplierByTier: { budget: 1.3, mid: 1.7, premium: 2.5 },
    itineraryTemplate: [
      { location: "Amboseli", activity: "Arrival + evening views of Kilimanjaro" },
      {
        location: "Amboseli National Park",
        activity: "Morning game drive (elephants + photos)",
      },
      { location: "Amboseli", activity: "Community visit + relaxed afternoon" },
    ],
  },
  {
    id: "lake_nakuru",
    name: "Lake Nakuru",
    styleTags: ["wildlife", "family"],
    interestTags: ["wildlife", "photography", "birding"],
    bestSeasons: ["dry", "wet"],
    minDays: 2,
    maxDays: 4,
    costMultiplierByTier: { budget: 1.0, mid: 1.3, premium: 1.9 },
    itineraryTemplate: [
      { location: "Lake Nakuru", activity: "Birding-focused drive + viewpoints" },
      { location: "Lake Nakuru", activity: "Rhino / wildlife spotting session" },
      { location: "Nakuru area", activity: "Leisure + local crafts time" },
    ],
  },
  {
    id: "samburu",
    name: "Samburu",
    styleTags: ["wildlife", "offbeat"],
    interestTags: ["wildlife", "photography", "adventure"],
    bestSeasons: ["dry"],
    minDays: 3,
    maxDays: 5,
    costMultiplierByTier: { budget: 1.4, mid: 1.8, premium: 2.6 },
    itineraryTemplate: [
      { location: "Samburu", activity: "Arrival + sunset game drive" },
      { location: "Samburu", activity: "Full day game drive (unique species)" },
      { location: "Samburu", activity: "Cultural experience and starry evening" },
    ],
  },
  {
    id: "diani",
    name: "Diani Beach",
    styleTags: ["beach", "relaxation"],
    interestTags: ["beach", "relaxation", "family"],
    bestSeasons: ["dry"],
    minDays: 3,
    maxDays: 7,
    costMultiplierByTier: { budget: 1.0, mid: 1.35, premium: 2.1 },
    itineraryTemplate: [
      { location: "Diani Beach", activity: "Beach day + snorkeling intro (optional)" },
      { location: "Diani", activity: "Swim/relax + local seafood lunch" },
      { location: "Coastline", activity: "Sunset walk and relaxation" },
    ],
  },
  {
    id: "tsavo",
    name: "Tsavo",
    styleTags: ["wildlife", "adventure"],
    interestTags: ["wildlife", "adventure", "hiking"],
    bestSeasons: ["dry", "wet"],
    minDays: 3,
    maxDays: 6,
    costMultiplierByTier: { budget: 1.2, mid: 1.6, premium: 2.4 },
    itineraryTemplate: [
      { location: "Tsavo", activity: "Arrival + first wildlife search" },
      { location: "Tsavo", activity: "Full day game drive (adventure + photos)" },
      { location: "Tsavo region", activity: "Scenic walk / light hike (optional)" },
    ],
  },
  {
    id: "hells_gate",
    name: "Hell's Gate",
    styleTags: ["adventure", "hiking"],
    interestTags: ["adventure", "hiking", "photography"],
    bestSeasons: ["dry"],
    minDays: 2,
    maxDays: 3,
    costMultiplierByTier: { budget: 0.9, mid: 1.15, premium: 1.7 },
    itineraryTemplate: [
      { location: "Hell's Gate", activity: "Hike through scenic viewpoints" },
      {
        location: "Hell's Gate",
        activity: "Optional cycling/rock formations + photos",
      },
      { location: "Hell's Gate", activity: "Relaxed evening + local dinner" },
    ],
  },
  {
    id: "lamu",
    name: "Lamu",
    styleTags: ["culture", "coast", "relaxation"],
    interestTags: ["culture", "coast", "relaxation", "family"],
    bestSeasons: ["wet", "dry"],
    minDays: 3,
    maxDays: 6,
    costMultiplierByTier: { budget: 0.95, mid: 1.2, premium: 1.8 },
    itineraryTemplate: [
      { location: "Lamu Old Town", activity: "Historic town walk + Swahili culture" },
      { location: "Lamu", activity: "Beach-relax or dhow area visit" },
      { location: "Lamu", activity: "Local food experience + crafts market" },
      { location: "Lamu", activity: "Sunset views + relaxed night" },
    ],
  },
];

const DESTS: DestDef[] = HARDCODED_DESTS;

const STYLE_OPTIONS = [
  "none",
  "city",
  "culture",
  "wildlife",
  "safari",
  "adventure",
  "beach",
  "relaxation",
  "family",
  "coast",
  "offbeat",
  "hiking",
];

const INTEREST_OPTIONS = [
  "wildlife",
  "photography",
  "culture",
  "beach",
  "relaxation",
  "adventure",
  "hiking",
  "birding",
  "family",
  "coast",
];

export function getKenyaDssInterestOptions(): string[] {
  return [...INTEREST_OPTIONS];
}

export function getKenyaDssStyleOptions(): string[] {
  return [...STYLE_OPTIONS];
}

function lowerAtom(value: unknown): string {
  if (value == null) return "";
  return String(value).trim().toLowerCase();
}

function normalizeInterests(list: unknown): string[] {
  if (!Array.isArray(list)) return [];
  return [
    ...new Set(
      list
        .map((x) => lowerAtom(x))
        .filter(Boolean)
        // Alias mapping is identity in your current Prolog dataset.
    ),
  ];
}

function normalizeStyle(styleIn: unknown): string {
  if (styleIn == null) return "none";
  const s = lowerAtom(styleIn);
  return s || "none";
}

function budgetTier(budgetPerDayKES: number): BudgetTier {
  if (budgetPerDayKES <= 12000) return "budget";
  if (budgetPerDayKES <= 26000) return "mid";
  return "premium";
}

function seasonForMonth(month: number): Season {
  const m = Number(month);
  if ([12, 1, 2, 6, 7, 8, 9].includes(m)) return "dry";
  return "wet";
}

function daysSane(days: number): number {
  const d = Number(days);
  if (Number.isInteger(d) && d > 0) return d;
  return 3;
}

function approxBudgetPerDay(tier: BudgetTier): number {
  if (tier === "budget") return 11000;
  if (tier === "mid") return 18000;
  return 32000;
}

function baseCostPerDay(tier: BudgetTier): number {
  if (tier === "budget") return 8000;
  if (tier === "mid") return 15000;
  return 30000;
}

function destById(id: string): DestDef | undefined {
  return DESTS.find((d) => d.id === id);
}

function intersectionSorted(a: string[], b: string[]): string[] {
  const setB = new Set(b);
  const raw = a.filter((x) => setB.has(x));
  // Prolog `sort/2` gives a deterministic ascending order.
  return [...new Set(raw)].sort((x, y) => (x < y ? -1 : x > y ? 1 : 0));
}

function clampToRange(x: number, lo: number, hi: number): number {
  if (x < lo) return lo;
  if (x > hi) return hi;
  return x;
}

function timeScore(days: number, minDays: number, maxDays: number): number {
  if (days >= minDays && days <= maxDays) return 12;
  const dist = Math.abs(days - clampToRange(days, minDays, maxDays));
  return -dist * 4;
}

function budgetScore(tier: BudgetTier, dest: DestDef): number {
  const base = baseCostPerDay(tier);
  const predictedPerDay = base * dest.costMultiplierByTier[tier];
  const approx = approxBudgetPerDay(tier);
  const diff = approx - predictedPerDay;

  if (diff >= 0) return 15;
  const absDiff = Math.abs(diff);
  const raw = Math.round(absDiff / 4000) * 8;
  return -Math.min(25, raw);
}

function buildItinerary(destId: string, days: number): ItineraryItem[] {
  const dest = destById(destId);
  if (!dest) return [];
  const template = dest.itineraryTemplate;
  const tLen = template.length;
  if (tLen === 0) return [];

  const out: ItineraryItem[] = [];
  for (let day = 1; day <= days; day++) {
    const index = ((day - 1) % tLen) + 1; // prolog uses 1-based nth1
    const act = template[index - 1];
    out.push({ day, location: act.location, activity: act.activity });
  }
  return out;
}

function estimatedBudgetKes(dest: DestDef, tier: BudgetTier, days: number): number {
  const base = baseCostPerDay(tier);
  const perDay = base * dest.costMultiplierByTier[tier];
  return perDay * days;
}

function takeTop<T>(list: T[], n: number): T[] {
  return list.slice(0, Math.max(0, n));
}

function reasonsForDest(args: {
  matched: string[];
  style: string;
  styleScore: number;
  season: Season;
  bestSeasons: Season[];
  days: number;
  minDays: number;
  maxDays: number;
  timeScoreVal: number;
  budgetScoreVal: number;
}): unknown[] {
  const {
    matched,
    style,
    styleScore,
    season,
    bestSeasons,
    days,
    minDays,
    maxDays,
    budgetScoreVal,
  } = args;

  const interestReasons = matched.map((h) => `Matched interest: ${h}`);
  const styleReason = style === "none" ? "No style preference" : style;
  const styleReasons =
    styleScore > 0 ? [{ style: styleReason }] : ["Style mismatch or neutral"];
  const seasonReasons = bestSeasons.includes(season)
    ? [{ season }]
    : ["Season likely less optimal"];
  const timeReasons =
    days >= minDays && days <= maxDays ? ["Good trip length fit"] : ["Trip length is a bit outside the ideal window"];
  const budgetReasons = [{ budgetScore: budgetScoreVal }];

  // Mirrors prolog: flatten_reasons([InterestReasons, StyleReasons, ...], Flat), then take_top(5, Flat).
  return takeTop([...interestReasons, ...styleReasons, ...seasonReasons, ...timeReasons, ...budgetReasons], 5);
}

export function decideKenyaDss(input: DssInput): DssResult {
  const budgetPerDayKES = Number(input.budgetPerDayKES);
  const tier = budgetTier(budgetPerDayKES);
  const season = seasonForMonth(Number(input.month));
  const days = daysSane(Number(input.days));
  const interests = normalizeInterests(input.interests);
  const style = normalizeStyle(input.style);

  const scored = DESTS.map((dest) => {
    const matchedInterests = intersectionSorted(interests, dest.interestTags);
    const interestsScore = matchedInterests.length * 25;
    const styleScore = style !== "none" && dest.styleTags.includes(style) ? 18 : 0;
    const seasonScore = dest.bestSeasons.includes(season) ? 20 : -8;
    const timeScoreVal = timeScore(days, dest.minDays, dest.maxDays);
    const budgetScoreVal = budgetScore(tier, dest);

    const score = interestsScore + styleScore + seasonScore + timeScoreVal + budgetScoreVal;
    const reasons = reasonsForDest({
      matched: matchedInterests,
      style,
      styleScore,
      season,
      bestSeasons: dest.bestSeasons,
      days,
      minDays: dest.minDays,
      maxDays: dest.maxDays,
      timeScoreVal,
      budgetScoreVal,
    });

    return {
      id: dest.id,
      name: dest.name,
      score,
      reasons,
      matchedInterests,
    } satisfies DestinationRecommendation;
  });

  // Prolog sorts by score; we keep deterministic tie ordering.
  const sorted = [...scored].sort((a, b) => b.score - a.score);

  const top3 = takeTop(sorted, 3);
  const topId = top3[0]?.id ?? sorted[0]?.id ?? "nairobi";
  const itinerary = buildItinerary(topId, days);
  const topDest = destById(topId) ?? DESTS[0];
  const estimatedBudgetKES = estimatedBudgetKes(topDest, tier, days);

  return {
    ok: true,
    inputs: {
      budgetPerDayKES,
      days,
      month: Number(input.month),
      interests,
      style: style === "none" ? undefined : style,
    },
    season,
    budgetTier: tier,
    recommendedDestinations: top3,
    itinerary,
    estimatedBudgetKES,
  };
}

