import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

type DssRequestBody = {
  budgetPerDayKES: number;
  days: number;
  month: number;
  interests: string[];
  style: string | null;
};

type DssResult = {
  ok: true;
  inputs: {
    budgetPerDayKES: number;
    days: number;
    month: number;
    interests: string[];
    style?: string | null;
  };
  season: "dry" | "wet";
  budgetTier: "budget" | "mid" | "premium";
  recommendedDestinations: Array<{
    id: string;
    name: string;
    score: number;
    reasons: unknown[];
    matchedInterests: string[];
  }>;
  itinerary: Array<{
    day: number;
    location: string;
    activity: string;
  }>;
  estimatedBudgetKES: number;
};

function resolveBackendDir(): string {
  const candidates = [
    path.resolve(process.cwd(), "backend"),
    path.resolve(process.cwd(), "..", "backend"),
  ];
  const found = candidates.find((p) => fs.existsSync(p));
  if (!found) {
    throw new Error("Could not find backend directory");
  }
  return found;
}

function resolveSwiplExe(): { exe: string; lookedAt: string[] } {
  const lookedAt: string[] = [];
  const fromEnv = process.env.SWIPL_BIN;
  if (fromEnv && fs.existsSync(fromEnv)) {
    return { exe: fromEnv, lookedAt };
  }

  const candidates = [
    "C:\\Program Files\\swipl\\bin\\swipl.exe",
    "C:\\Program Files (x86)\\swipl\\bin\\swipl.exe",
    "C:\\Program Files\\SWI-Prolog\\bin\\swipl.exe",
  ];

  for (const p of candidates) {
    lookedAt.push(p);
    if (fs.existsSync(p)) return { exe: p, lookedAt };
  }

  // Fall back to PATH.
  return { exe: "swipl", lookedAt };
}

export async function POST(req: Request): Promise<Response> {
  const body = (await req.json()) as Partial<DssRequestBody>;

  const backendDir = resolveBackendDir();
  const runnerPath = path.join(backendDir, "dss_api_runner.pl");
  const { exe: swiplBin, lookedAt } = resolveSwiplExe();

  const input: DssRequestBody = {
    budgetPerDayKES: Number(body.budgetPerDayKES ?? 0),
    days: Number(body.days ?? 0),
    month: Number(body.month ?? 0),
    interests: Array.isArray(body.interests) ? body.interests.map(String) : [],
    style: body.style == null ? null : String(body.style),
  };

  const jsonIn = JSON.stringify(input);

  return await new Promise((resolve) => {
    const child = spawn(swiplBin, ["-q", "-f", runnerPath, "--", jsonIn], {
      cwd: backendDir,
      stdio: ["ignore", "pipe", "pipe"],
    });

    let stdout = "";
    let stderr = "";

    child.on("error", (err: unknown) => {
      const e = err as { code?: string; message?: string };
      if (e.code === "ENOENT") {
        resolve(
          new Response(
            JSON.stringify({
              error: "SWI-Prolog not found (spawn ENOENT)",
              details: {
                swiplBin,
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                path: (process.env as any).PATH ?? null,
                lookedAt,
                hint:
                  "Install SWI-Prolog and ensure `swipl` is in PATH, or set env var `SWIPL_BIN` to the full path of swipl.exe (e.g. C:\\Program Files\\swipl\\bin\\swipl.exe).",
              },
            }),
            { status: 500, headers: { "Content-Type": "application/json" } },
          ),
        );
        return;
      }

      resolve(
        new Response(
          JSON.stringify({
            error: "Failed to start SWI-Prolog",
            details: { message: e.message ?? String(err) },
          }),
          { status: 500, headers: { "Content-Type": "application/json" } },
        ),
      );
    });

    if (child.stdout) {
      child.stdout.setEncoding("utf8");
      child.stdout.on("data", (chunk) => {
        stdout += chunk;
      });
    }
    if (child.stderr) {
      child.stderr.setEncoding("utf8");
      child.stderr.on("data", (chunk) => {
        stderr += chunk;
      });
    }

    child.on("close", (code) => {
      if (code !== 0) {
        resolve(
          new Response(
            JSON.stringify({
              error: `SWI-Prolog exited with code ${code}`,
              details: stderr.trim(),
            }),
            { status: 500, headers: { "Content-Type": "application/json" } },
          ),
        );
        return;
      }

      try {
        const parsed = JSON.parse(stdout.trim()) as DssResult;
        resolve(
          new Response(JSON.stringify(parsed), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          }),
        );
      } catch {
        resolve(
          new Response(
            JSON.stringify({
              error: "Failed to parse Prolog output as JSON",
              details: { stdout: stdout.trim(), stderr: stderr.trim() },
            }),
            { status: 500, headers: { "Content-Type": "application/json" } },
          ),
        );
      }
    });
  });
}

