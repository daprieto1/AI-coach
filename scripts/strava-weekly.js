#!/usr/bin/env node

/**
 * strava_weekly.js
 * Fetches all Strava activities between two explicit dates (inclusive)
 * and saves a structured JSON report to disk.
 *
 * Usage:
 *   node scripts/strava-weekly.js 2026-05-18 2026-05-24   → explicit date range
 *   node scripts/strava-weekly.js                          → current Mon–Sun week
 */

import fs from "fs";
import path from "path";
import https from "https";

// ─── CONFIG ──────────────────────────────────────────────────────────────────

const ACCESS_TOKEN = "6d2ed4c39c922dc5aa57b31be87ed2660978f0f8"; // ← paste your Strava access token

// ─── DATE HELPERS ─────────────────────────────────────────────────────────────

/** Returns a UTC Date from a "YYYY-MM-DD" string, ignoring local timezone. */
function parseDate(str) {
  const [y, m, d] = str.split("-").map(Number);
  if (!y || !m || !d) throw new Error(`Invalid date: "${str}" — expected YYYY-MM-DD`);
  return new Date(Date.UTC(y, m - 1, d));
}

/** Returns the Monday and Sunday of the current local week. */
function currentWeekRange() {
  const now = new Date();
  const day = now.getDay() || 7; // Mon=1 … Sun=7
  const monday = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate() - (day - 1)));
  const sunday = new Date(monday);
  sunday.setUTCDate(monday.getUTCDate() + 6);
  return { monday, sunday };
}

function parseArgs() {
  const args = process.argv.slice(2);

  if (args.length === 0) {
    return currentWeekRange();
  }

  if (args.length === 2) {
    const monday = parseDate(args[0]);
    const sunday = parseDate(args[1]);
    if (sunday < monday) throw new Error("End date must be on or after start date.");
    return { monday, sunday };
  }

  throw new Error("Usage: node strava_weekly.js [YYYY-MM-DD YYYY-MM-DD]");
}

// ─── HTTP HELPER ──────────────────────────────────────────────────────────────

function httpGet(url) {
  return new Promise((resolve, reject) => {
    const opts = {
      headers: { Authorization: `Bearer ${ACCESS_TOKEN}` },
    };
    https.get(url, opts, (res) => {
      let body = "";
      res.on("data", (chunk) => (body += chunk));
      res.on("end", () => {
        if (res.statusCode === 401) {
          reject(new Error("401 Unauthorized — token expired or invalid. Refresh your access token."));
          return;
        }
        if (res.statusCode === 429) {
          reject(new Error("429 Rate limit hit — Strava allows 100 req/15min and 1000 req/day."));
          return;
        }
        if (res.statusCode !== 200) {
          reject(new Error(`HTTP ${res.statusCode}: ${body}`));
          return;
        }
        try {
          resolve(JSON.parse(body));
        } catch {
          reject(new Error("Failed to parse response JSON"));
        }
      });
    }).on("error", reject);
  });
}

// ─── STRAVA FETCHER ───────────────────────────────────────────────────────────

async function fetchActivities(afterTs, beforeTs, fromStr, toStr) {
  const activities = [];
  let page = 1;

  while (true) {
    const url =
      `https://www.strava.com/api/v3/athlete/activities` +
      `?after=${afterTs}&before=${beforeTs}&per_page=200&page=${page}`;

    process.stdout.write(`  Fetching page ${page}...`);
    const batch = await httpGet(url);

    if (!Array.isArray(batch) || batch.length === 0) {
      console.log(" done.");
      break;
    }

    // ⚠️  Strava's after/before filter is not strict — it can return activities
    // slightly outside the requested range. Filter by start_date_local instead.
    const filtered = batch.filter(act => {
      const actDate = (act.start_date_local || act.start_date || "").slice(0, 10);
      return actDate >= fromStr && actDate <= toStr;
    });

    const skipped = batch.length - filtered.length;
    console.log(` ${batch.length} received, ${filtered.length} in range${skipped > 0 ? `, ${skipped} skipped (outside range)` : ""}.`);

    activities.push(...filtered);
    page++;
  }

  return activities;
}

// ─── REPORT BUILDER ───────────────────────────────────────────────────────────

function buildReport(activities, meta) {
  const byType = {};

  const mapped = activities.map((act) => {
    const sport = act.sport_type ?? act.type ?? "Unknown";
    const distKm = +(act.distance / 1000).toFixed(2);
    const movingMin = +(act.moving_time / 60).toFixed(1);
    const avgPace =
      act.average_speed > 0
        ? +((1000 / act.average_speed) / 60).toFixed(2)
        : null;

    if (!byType[sport]) {
      byType[sport] = { count: 0, distance_km: 0, moving_time_min: 0, elevation_m: 0, suffer_score: 0 };
    }
    byType[sport].count           += 1;
    byType[sport].distance_km     += distKm;
    byType[sport].moving_time_min += movingMin;
    byType[sport].elevation_m     += act.total_elevation_gain ?? 0;
    byType[sport].suffer_score    += act.suffer_score ?? 0;

    return {
      id:                  act.id,
      name:                act.name,
      sport_type:          sport,
      date:                act.start_date_local,
      distance_km:         distKm,
      moving_time_min:     movingMin,
      elapsed_time_min:    +(act.elapsed_time / 60).toFixed(1),
      elevation_m:         act.total_elevation_gain ?? 0,
      avg_pace_min_km:     avgPace,
      avg_speed_kmh:       act.average_speed
                             ? +(act.average_speed * 3.6).toFixed(1)
                             : null,
      avg_heartrate:       act.average_heartrate ?? null,
      max_heartrate:       act.max_heartrate ?? null,
      avg_watts:           act.average_watts ?? null,
      normalized_power:    act.weighted_average_watts ?? null,
      intensity_factor:    act.device_watts && act.weighted_average_watts && act.average_watts
                             ? +(act.weighted_average_watts / act.average_watts).toFixed(3)
                             : null,
      suffer_score:        act.suffer_score ?? null,
      perceived_exertion:  act.perceived_exertion ?? null,
      trainer:             act.trainer ?? false,
      commute:             act.commute ?? false,
      gear_id:             act.gear_id ?? null,
      kudos:               act.kudos_count ?? 0,
    };
  });

  for (const sport of Object.keys(byType)) {
    byType[sport].distance_km     = +byType[sport].distance_km.toFixed(2);
    byType[sport].moving_time_min = +byType[sport].moving_time_min.toFixed(1);
    byType[sport].elevation_m     = +byType[sport].elevation_m.toFixed(0);
  }

  return {
    meta: {
      ...meta,
      generated_at:     new Date().toISOString(),
      total_activities: activities.length,
    },
    weekly_summary: {
      total_distance_km:     +Object.values(byType).reduce((s, t) => s + t.distance_km, 0).toFixed(2),
      total_moving_time_min: +Object.values(byType).reduce((s, t) => s + t.moving_time_min, 0).toFixed(1),
      total_elevation_m:     +Object.values(byType).reduce((s, t) => s + t.elevation_m, 0).toFixed(0),
      total_suffer_score:    Object.values(byType).reduce((s, t) => s + t.suffer_score, 0),
      by_sport:              byType,
    },
    activities: mapped,
  };
}

// ─── MAIN ─────────────────────────────────────────────────────────────────────

async function main() {
  if (ACCESS_TOKEN === "YOUR_ACCESS_TOKEN_HERE") {
    console.error("❌  Set your ACCESS_TOKEN at the top of the script.");
    process.exit(1);
  }

  const { monday, sunday } = parseArgs();

  const fromStr = monday.toISOString().slice(0, 10); // "YYYY-MM-DD"
  const toStr   = sunday.toISOString().slice(0, 10);

  // Timestamps for Strava query (UTC, with a ±1 day buffer to account for
  // Strava's leaky boundary behavior — client-side filter catches the rest)
  const afterTs  = Math.floor(monday.getTime() / 1000) - 86400; // 1 day before
  const beforeTs = Math.floor(sunday.getTime()  / 1000) + 86400; // 1 day after

  const meta = { from: fromStr, to: toStr };

  console.log(`\n📅  ${fromStr} → ${toStr}\n`);

  const raw    = await fetchActivities(afterTs, beforeTs, fromStr, toStr);
  const report = buildReport(raw, meta);

  const filename = `data/strava_${fromStr}_${toStr}.json`;
  fs.writeFileSync(path.resolve(filename), JSON.stringify(report, null, 2), "utf-8");

  console.log(`\n✅  ${raw.length} activities saved to: ${filename}`);
  console.log(`    Total distance : ${report.weekly_summary.total_distance_km} km`);
  console.log(`    Total time     : ${report.weekly_summary.total_moving_time_min} min`);
  console.log(`    Total elevation: ${report.weekly_summary.total_elevation_m} m`);
  console.log("\n    By sport:");
  for (const [sport, stats] of Object.entries(report.weekly_summary.by_sport)) {
    console.log(`      ${sport.padEnd(14)} ${stats.count}x  ${stats.distance_km} km  ${stats.moving_time_min} min`);
  }
  console.log("");
}

main().catch((err) => {
  console.error("❌ ", err.message);
  process.exit(1);
});
