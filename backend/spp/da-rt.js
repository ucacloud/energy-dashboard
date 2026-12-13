/**
 * Day-Ahead vs Real-Time LMPs for one operating day, by settlement location.
 *
 * Sources (SPP Marketplace public file browser, no login):
 *   DA: da-lmp-by-settlement-location  /YYYY/MM/By_Day/DA-LMP-SL-YYYYMMDD0100.csv   (hourly)
 *   RT: rtbm-lmp-by-location            /YYYY/MM/By_Day/RTBM-LMP-DAILY-SL-YYYYMMDD.csv (5-minute)
 *
 * Both files are streamed and reduced to hourly values per location, so a
 * large RT file never sits in memory. RT is averaged to hourly (12 x 5-min)
 * to compare against the hourly DA price. Past days never change, so a
 * complete day is cached for 12 hours; partial days for 10 minutes.
 *
 * Note: SPP posts the full-day RT file about 5 days after the operating day
 * (e.g. Dec 1 is posted Dec 6, 6 PM). So the default day is the latest day
 * that has an RT daily file, found via the file browser's folder listing.
 */
const { Readable } = require('stream');
const readline = require('readline');
const { parseCsvLine } = require('./csv');
const { parseGmt } = require('./rt-lmp');

const PORTAL = 'https://portal.spp.org/file-browser-api';
const BASE = `${PORTAL}/download`;
const TIMEOUT_MS = 90 * 1000;
const FULL_DAY_CACHE_MS = 12 * 60 * 60 * 1000;
const PARTIAL_CACHE_MS = 10 * 60 * 1000;
const MAX_CACHED_DAYS = 4;

const cache = new Map(); // date -> { at, ttl, value: Promise<DayData> }

function daUrl(date) {
  const [y, m, d] = date.split('-');
  return `${BASE}/da-lmp-by-settlement-location?path=/${y}/${m}/By_Day/DA-LMP-SL-${y}${m}${d}0100.csv`;
}

function rtUrl(date) {
  const [y, m, d] = date.split('-');
  return `${BASE}/rtbm-lmp-by-location?path=/${y}/${m}/By_Day/RTBM-LMP-DAILY-SL-${y}${m}${d}.csv`;
}

/** Hour-ending timestamp (UTC ISO) for an interval end: round up to the hour. */
function hourEndingKey(date) {
  const t = date.getTime();
  const hour = 60 * 60 * 1000;
  return new Date(Math.ceil(t / hour) * hour).toISOString();
}

/**
 * Stream a CSV and fold rows into Map<location, Map<hourEndIso, {sum, n}>>.
 */
async function streamHourly(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!res.ok) throw new Error(`SPP responded ${res.status} for ${url}`);

  const rl = readline.createInterface({ input: Readable.fromWeb(res.body), crlfDelay: Infinity });
  const byLoc = new Map();
  let idx = null;

  for await (const line of rl) {
    if (!line.trim()) continue;
    const cells = parseCsvLine(line);
    if (!idx) {
      const find = (...names) => names.map((n) => cells.indexOf(n)).find((i) => i >= 0) ?? -1;
      idx = {
        time: find('GMTIntervalEnd', 'GMT Interval'),
        loc: find('Settlement Location', 'Settlement Location Name'),
        lmp: find('LMP'),
      };
      if (idx.time < 0 || idx.loc < 0 || idx.lmp < 0) throw new Error(`Unexpected columns: ${cells.join(',')}`);
      continue;
    }
    const when = parseGmt(cells[idx.time]);
    const lmp = Number(cells[idx.lmp]);
    const loc = cells[idx.loc];
    if (!when || !loc || !Number.isFinite(lmp)) continue;

    const key = hourEndingKey(when);
    let hours = byLoc.get(loc);
    if (!hours) byLoc.set(loc, (hours = new Map()));
    const agg = hours.get(key) ?? { sum: 0, n: 0 };
    agg.sum += lmp;
    agg.n += 1;
    hours.set(key, agg);
  }
  return byLoc;
}

async function loadDay(date) {
  const [da, rt] = await Promise.allSettled([streamHourly(daUrl(date)), streamHourly(rtUrl(date))]);
  if (da.status === 'rejected') throw da.reason;
  if (rt.status === 'rejected') console.warn('[spp] RT daily file unavailable:', rt.reason.message);
  return {
    date,
    da: da.value,
    rt: rt.status === 'fulfilled' ? rt.value : new Map(),
    rtAvailable: rt.status === 'fulfilled',
    fetchedAt: new Date().toISOString(),
  };
}

function getDay(date) {
  const hit = cache.get(date);
  if (hit && Date.now() - hit.at < hit.ttl) return hit.value;

  const value = loadDay(date);
  const entry = { at: Date.now(), ttl: PARTIAL_CACHE_MS, value };
  cache.set(date, entry);
  value
    .then((d) => {
      if (d.rtAvailable) entry.ttl = FULL_DAY_CACHE_MS;
    })
    .catch(() => cache.delete(date));

  while (cache.size > MAX_CACHED_DAYS) cache.delete(cache.keys().next().value);
  return value;
}

const CPT_HOUR = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', hour: '2-digit', hour12: false });

function hourEndingLabel(iso) {
  const h = Number(CPT_HOUR.format(new Date(iso)));
  return h === 0 ? 24 : h; // HE24 is midnight at the end of the day
}

function seriesFor(day, location, source) {
  const da = day.da.get(location) ?? new Map();
  const rt = day.rt.get(location) ?? new Map();
  const keys = [...new Set([...da.keys(), ...rt.keys()])].sort();
  const hours = keys.map((k) => {
    const d = da.get(k);
    const r = rt.get(k);
    return {
      intervalEnd: k,
      hourEnding: hourEndingLabel(k),
      da: d ? round(d.sum / d.n) : null,
      rt: r ? round(r.sum / r.n) : null,
      rtIntervals: r ? r.n : 0,
    };
  });
  return {
    source,
    date: day.date,
    location,
    rtAvailable: day.rtAvailable,
    fetchedAt: day.fetchedAt,
    locations: [...day.da.keys()].sort(),
    hours,
  };
}

const round = (v) => Math.round(v * 100) / 100;

/* ---------- sample fallback ---------- */

function sampleSeries(date, location) {
  const locations = ['SPPNORTH_HUB', 'SPPSOUTH_HUB'];
  const loc = locations.includes(location) ? location : locations[0];
  const offset = loc === 'SPPSOUTH_HUB' ? 4 : 0;
  // Typical winter shape: morning and evening peaks, wind-driven overnight lows.
  const base = [18, 16, 15, 15, 17, 24, 33, 38, 34, 29, 26, 24, 23, 22, 23, 26, 32, 41, 44, 39, 33, 28, 23, 20];
  const noise = [2, -3, -6, -9, -2, 4, 9, -4, 3, -2, 1, 0, -3, -1, 2, 6, 14, 22, 5, -6, -3, 1, -2, 0];
  const startUtc = Date.parse(`${date}T06:00:00Z`); // midnight CST
  const hours = base.map((b, i) => ({
    intervalEnd: new Date(startUtc + (i + 1) * 3600_000).toISOString(),
    hourEnding: i + 1,
    da: round(b + offset),
    rt: round(b + offset + noise[i] * (loc === 'SPPSOUTH_HUB' ? 1.2 : 1)),
    rtIntervals: 12,
  }));
  return { source: 'sample', date, location: loc, rtAvailable: true, fetchedAt: new Date().toISOString(), locations, hours };
}

/** Fallback operating day: yesterday in Central time. */
function defaultDate() {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago' }).format(new Date());
  const d = new Date(`${today}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

let latestRtCache = { at: 0, value: null };

/** Latest operating day with a published RT daily file (checks this month and last month). */
async function latestRtDailyDate() {
  if (Date.now() - latestRtCache.at < 60 * 60 * 1000 && latestRtCache.value) return latestRtCache.value;
  const today = new Date(`${new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago' }).format(new Date())}T12:00:00Z`);
  const months = [0, 1].map((back) => {
    const d = new Date(today);
    d.setUTCDate(1);
    d.setUTCMonth(d.getUTCMonth() - back);
    return `/${d.getUTCFullYear()}/${String(d.getUTCMonth() + 1).padStart(2, '0')}/By_Day`;
  });
  for (const folder of months) {
    try {
      const res = await fetch(`${PORTAL}/?fsName=rtbm-lmp-by-location&type=folder&path=${encodeURIComponent(folder)}`, {
        signal: AbortSignal.timeout(15000),
      });
      if (!res.ok) continue;
      const items = await res.json();
      const dates = (Array.isArray(items) ? items : [])
        .map((i) => /RTBM-LMP-DAILY-SL-(\d{4})(\d{2})(\d{2})\.csv$/.exec(i.name ?? ''))
        .filter(Boolean)
        .map((m) => `${m[1]}-${m[2]}-${m[3]}`)
        .sort();
      if (dates.length) {
        latestRtCache = { at: Date.now(), value: dates[dates.length - 1] };
        return latestRtCache.value;
      }
    } catch (err) {
      console.warn('[spp] RT folder listing failed:', err.message);
    }
  }
  return null;
}

async function getDaRt(date, location) {
  const latestRtDate = await latestRtDailyDate();
  const day = date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : latestRtDate ?? defaultDate();
  const loc = location || 'SPPNORTH_HUB';
  try {
    return { ...seriesFor(await getDay(day), loc, 'live'), latestRtDate };
  } catch (err) {
    console.warn('[spp] DA/RT load failed:', err.message);
    return { ...sampleSeries(day, loc), latestRtDate };
  }
}

module.exports = { getDaRt, defaultDate, hourEndingKey };
