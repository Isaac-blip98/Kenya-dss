"use client";

import { useState, type FormEvent } from "react";
import {
  getKenyaDssInterestOptions,
  getKenyaDssStyleOptions,
  type DssResult,
} from "@/lib/kenyaDss";

const DEFAULT_INTERESTS = ["wildlife", "photography"];
const INTEREST_OPTIONS = getKenyaDssInterestOptions();
const STYLE_OPTIONS = getKenyaDssStyleOptions();

export default function ClientHome() {
  const [budgetPerDayKES, setBudgetPerDayKES] = useState<number>(15000);
  const [days, setDays] = useState<number>(4);
  const [month, setMonth] = useState<number>(6);
  const [interests, setInterests] = useState<string[]>(DEFAULT_INTERESTS);
  const [style, setStyle] = useState<string>("none");
  const [result, setResult] = useState<DssResult | null>(null);

  function toggleInterest(tag: string) {
    setInterests((prev) => {
      if (prev.includes(tag)) return prev.filter((x) => x !== tag);
      return [...prev, tag];
    });
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();

    const response = await fetch("/api/dss/decide", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        budgetPerDayKES,
        days,
        month,
        interests,
        style: style === "none" ? null : style,
      }),
    });

    const json = (await response.json()) as DssResult | { error: unknown };
    if (!response.ok) {
      // Keep UI simple: show an empty result on errors.
      setResult(null);
      return;
    }

    setResult(json as DssResult);
  }

  return (
    <div className="min-h-screen bg-zinc-50 font-sans dark:bg-black" suppressHydrationWarning>
      <main className="mx-auto w-full max-w-5xl px-4 py-10">
        <header className="mb-6">
          <h1 className="text-3xl font-semibold tracking-tight text-black dark:text-zinc-50">
            Kenya DSS: Destination Decision Support
          </h1>
          <p className="mt-2 text-zinc-600 dark:text-zinc-400">
            Enter your trip preferences and the DSS recommends top destinations and a simple day-by-day itinerary.
          </p>
        </header>

        <form onSubmit={onSubmit} className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <label className="flex flex-col gap-2">
            <span className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
              Budget per day (KES)
            </span>
            <input
              className="rounded-md border border-zinc-200 bg-white px-3 py-2 text-black outline-none focus:border-zinc-400 dark:border-zinc-800 dark:bg-black dark:text-zinc-50"
              type="number"
              value={budgetPerDayKES}
              min={0}
              step={100}
              onChange={(e) => setBudgetPerDayKES(Number(e.target.value))}
            />
          </label>

          <label className="flex flex-col gap-2">
            <span className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
              Trip length (days)
            </span>
            <input
              className="rounded-md border border-zinc-200 bg-white px-3 py-2 text-black outline-none focus:border-zinc-400 dark:border-zinc-800 dark:bg-black dark:text-zinc-50"
              type="number"
              value={days}
              min={1}
              step={1}
              onChange={(e) => setDays(Number(e.target.value))}
            />
          </label>

          <label className="flex flex-col gap-2">
            <span className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
              Month (1..12)
            </span>
            <input
              className="rounded-md border border-zinc-200 bg-white px-3 py-2 text-black outline-none focus:border-zinc-400 dark:border-zinc-800 dark:bg-black dark:text-zinc-50"
              type="number"
              value={month}
              min={1}
              max={12}
              step={1}
              onChange={(e) => setMonth(Number(e.target.value))}
            />
          </label>

          <label className="flex flex-col gap-2">
            <span className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
              Style preference (optional)
            </span>
            <select
              className="rounded-md border border-zinc-200 bg-white px-3 py-2 text-black outline-none focus:border-zinc-400 dark:border-zinc-800 dark:bg-black dark:text-zinc-50"
              value={style}
              onChange={(e) => setStyle(e.target.value)}
            >
              {STYLE_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>

          <div className="md:col-span-2">
            <div className="mb-2 text-sm font-medium text-zinc-800 dark:text-zinc-200">
              Interests
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
              {INTEREST_OPTIONS.map((tag) => {
                const checked = interests.includes(tag);
                return (
                  <label
                    key={tag}
                    className="flex cursor-pointer items-center gap-2 rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-800 dark:border-zinc-800 dark:bg-black dark:text-zinc-200"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleInterest(tag)}
                    />
                    <span className="capitalize">{tag}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="md:col-span-2">
            <button
              type="submit"
              className="w-full rounded-md bg-zinc-900 px-4 py-3 text-white transition hover:bg-zinc-800 dark:bg-zinc-100 dark:text-black"
            >
              Get recommendations
            </button>
          </div>
        </form>

        {result && (
          <section className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-lg border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-black">
              <h2 className="text-lg font-semibold text-black dark:text-zinc-50">
                Top destination recommendations
              </h2>
              <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                Season: <span className="font-medium">{result.season}</span> · Budget tier:{" "}
                <span className="font-medium">{result.budgetTier}</span>
              </p>

              <div className="mt-4 space-y-4">
                {result.recommendedDestinations.map((d) => (
                  <div key={d.id} className="rounded-md bg-zinc-50 p-4 dark:bg-zinc-900/30">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-base font-semibold text-black dark:text-zinc-50">
                          {d.name}
                        </div>
                        <div className="text-xs text-zinc-500 dark:text-zinc-400">
                          Score: {d.score}
                        </div>
                      </div>
                      <div className="text-xs text-zinc-500 dark:text-zinc-400">
                        Matched: {d.matchedInterests.length}
                      </div>
                    </div>

                    {d.matchedInterests.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {d.matchedInterests.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-full bg-white px-2 py-1 text-xs text-zinc-700 ring-1 ring-zinc-200 dark:bg-black dark:text-zinc-200 dark:ring-zinc-800"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="mt-3 text-sm">
                      <div className="font-medium text-zinc-800 dark:text-zinc-200">
                        Reasons
                      </div>
                      <ul className="mt-2 list-disc pl-5 text-zinc-700 dark:text-zinc-300">
                        {d.reasons.map((r, idx) => (
                          <li key={idx}>
                            {typeof r === "string"
                              ? r
                              : Array.isArray(r)
                                ? String(r)
                                : typeof r === "object" && r
                                  ? Object.entries(r as Record<string, unknown>)
                                      .map(([k, v]) => `${k}: ${String(v)}`)
                                      .join(", ")
                                  : String(r)}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-lg border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-black">
              <h2 className="text-lg font-semibold text-black dark:text-zinc-50">
                Suggested itinerary
              </h2>
              <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                Estimated budget:{" "}
                <span className="font-medium">
                  {result.estimatedBudgetKES.toLocaleString()}
                </span>{" "}
                KES
              </p>

              <div className="mt-4 space-y-3">
                {result.itinerary.map((item) => (
                  <div
                    key={item.day}
                    className="rounded-md border border-zinc-200 p-3 dark:border-zinc-800"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="text-sm font-semibold text-black dark:text-zinc-50">
                        Day {item.day}
                      </div>
                      <div className="text-xs text-zinc-500 dark:text-zinc-400">
                        {item.location}
                      </div>
                    </div>
                    <div className="mt-1 text-sm text-zinc-700 dark:text-zinc-300">
                      {item.activity}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

