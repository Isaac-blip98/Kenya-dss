import fs from "node:fs";
import path from "node:path";

// scripts/ runs from `frontend/`, so backend lives one level up.
const repoRoot = path.resolve(process.cwd(), "..");
const backendDir = path.join(repoRoot, "backend");
const rulesPath = path.join(backendDir, "kenya_rules.pl");
const dataPath = path.join(backendDir, "kenya_data.pl");

// Write into `frontend/src/generated` so the app can import it.
const outDir = path.join(process.cwd(), "src", "generated");
const outPath = path.join(outDir, "kenyaDssData.json");

function parseTagList(listContent) {
  return listContent
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function parseDests(kenyaDataPl) {
  const destRe =
    /dest\(([a-zA-Z_][a-zA-Z0-9_]*),\s*"([^"]+)"\s*,\s*\[([^\]]*)\]\s*,\s*\[([^\]]*)\]\s*,\s*\[([^\]]*)\]\s*,\s*(\d+)\s*,\s*(\d+)\)\./g;

  const dests = [];
  for (const m of kenyaDataPl.matchAll(destRe)) {
    const id = m[1];
    const name = m[2];
    const styleTags = parseTagList(m[3]).map((t) => t.toLowerCase());
    const interestTags = parseTagList(m[4]).map((t) => t.toLowerCase());
    const bestSeasons = parseTagList(m[5]).map((t) => t.toLowerCase());
    const minDays = Number(m[6]);
    const maxDays = Number(m[7]);
    dests.push({
      id,
      name,
      styleTags,
      interestTags,
      bestSeasons,
      minDays,
      maxDays,
      costMultiplierByTier: {
        budget: null,
        mid: null,
        premium: null,
      },
    });
  }
  return dests;
}

function parseDestMultipliers(kenyaDataPl) {
  const multRe =
    /dest_cost_multiplier\(([a-zA-Z_][a-zA-Z0-9_]*),\s*(budget|mid|premium),\s*([0-9.]+)\)\./g;
  const out = new Map(); // destId -> {tier->mult}

  for (const m of kenyaDataPl.matchAll(multRe)) {
    const id = m[1];
    const tier = m[2];
    const mult = Number(m[3]);
    if (!out.has(id)) out.set(id, {});
    out.get(id)[tier] = mult;
  }

  return out;
}

function parseBaseCosts(kenyaDataPl) {
  const baseRe =
    /base_cost_per_day\((budget|mid|premium),\s*([0-9]+)\)\./g;
  const out = { budget: 0, mid: 0, premium: 0 };

  for (const m of kenyaDataPl.matchAll(baseRe)) {
    out[m[1]] = Number(m[2]);
  }
  return out;
}

function parseInterestTagAliases(kenyaDataPl) {
  const aliasRe =
    /interest_tag_alias\(([a-zA-Z_][a-zA-Z0-9_]*),\s*([a-zA-Z_][a-zA-Z0-9_]*)\)\./g;
  const out = {};
  for (const m of kenyaDataPl.matchAll(aliasRe)) {
    const inTag = m[1].toLowerCase();
    const outTag = m[2].toLowerCase();
    out[inTag] = outTag;
  }
  return out;
}

function parseApproxBudgetPerDay(kenyaRulesPl) {
  const approxRe =
    /approx_budget_per_day\((budget|mid|premium),\s*([0-9]+)\)\./g;
  const out = { budget: 0, mid: 0, premium: 0 };
  for (const m of kenyaRulesPl.matchAll(approxRe)) {
    out[m[1]] = Number(m[2]);
  }
  return out;
}

function parseItineraryTemplates(kenyaRulesPl) {
  const tplRe =
    /itinerary_template\(([a-zA-Z_][a-zA-Z0-9_]*),\s*\[\s*([\s\S]*?)\]\)\./g;
  const out = {};

  const activityRe =
    /activity\{\s*location:"([^"]+)"\s*,\s*activity:"([^"]+)"\s*\}\s*,?/g;

  for (const m of kenyaRulesPl.matchAll(tplRe)) {
    const destId = m[1];
    const body = m[2];

    const activities = [];
    for (const a of body.matchAll(activityRe)) {
      activities.push({
        location: a[1],
        activity: a[2],
      });
    }
    out[destId] = activities;
  }

  return out;
}

function main() {
  const rulesPl = fs.readFileSync(rulesPath, "utf8");
  const dataPl = fs.readFileSync(dataPath, "utf8");

  const dests = parseDests(dataPl);
  const mults = parseDestMultipliers(dataPl);
  const baseCostPerDayByTier = parseBaseCosts(dataPl);
  const interestTagAliasMap = parseInterestTagAliases(dataPl);
  const approxBudgetPerDayByTier = parseApproxBudgetPerDay(rulesPl);
  const itineraryTemplateById = parseItineraryTemplates(rulesPl);

  for (const d of dests) {
    const m = mults.get(d.id) ?? {};
    d.costMultiplierByTier.budget = m.budget ?? d.costMultiplierByTier.budget;
    d.costMultiplierByTier.mid = m.mid ?? d.costMultiplierByTier.mid;
    d.costMultiplierByTier.premium =
      m.premium ?? d.costMultiplierByTier.premium;

    d.itineraryTemplate = itineraryTemplateById[d.id] ?? [];
  }

  const allStyleTags = new Set();
  const allInterestTags = new Set();
  for (const d of dests) {
    for (const t of d.styleTags) allStyleTags.add(t);
    for (const t of d.interestTags) allInterestTags.add(t);
  }

  const payload = {
    version: 1,
    dests,
    baseCostPerDayByTier,
    approxBudgetPerDayByTier,
    interestTagAliasMap,
    styleOptions: ["none", ...Array.from(allStyleTags).sort()],
    interestOptions: Array.from(allInterestTags).sort(),
  };

  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(payload, null, 2), "utf8");
  console.log(`Wrote ${path.relative(process.cwd(), outPath)}`);
}

main();

