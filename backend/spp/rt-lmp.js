/**
 * Latest SPP Real-Time Balancing Market (RTBM) LMPs by settlement location.
 *
 * Source: SPP Marketplace public file browser (no login required).
 *   https://portal.spp.org (file browser: RTBM LMP by settlement location)
 * The "latestInterval" file is replaced every 5 minutes.
 *
 * Results are cached for 5 minutes. If SPP can't be reached we serve the
 * last good snapshot (marked "stale"), and if we never had one, a bundled
 * sample file (marked "sample").
 */
const fs = require('fs');
const path = require('path');
const { parseCsv } = require('./csv');

const RT_LATEST_URL =
  'https://portal.spp.org/file-browser-api/download/rtbm-lmp-by-location?path=%2FRTBM-LMP-SL-latestInterval.csv';
const SAMPLE_FILE = path.join(__dirname, '..', 'data', 'sample-rtbm-lmp-sl.csv');
const CACHE_MS = 5 * 60 * 1000;
const TIMEOUT_MS = 15 * 1000;
const RETRY_AFTER_FAILURE_MS = 60 * 1000;

let lastGood = null; // { payload, fetchedAtMs }
let inFlight = null;
let lastFailureMs = 0;

/** Normalise one CSV record (SPP uses slightly different headers across files). */
function toRow(r) {
  const num = (v) => (v === '' || v == null ? null : Number(v));
  return {
    location: r['Settlement Location'] ?? r['Settlement Location Name'] ?? '',
    pnode: r['Pnode'] ?? r['PNODE Name'] ?? '',
    lmp: num(r['LMP']),
    mec: num(r['MEC']),
    mcc: num(r['MCC']),
    mlc: num(r['MLC']),
    gmtIntervalEnd: r['GMTIntervalEnd'] ?? r['GMT Interval'] ?? '',
  };
}

/** SPP timestamps are GMT; accept epoch ms, ISO, or M/D/YYYY HH:mm[:ss]. */
function parseGmt(value) {
  if (!value) return null;
  if (/^\d{12,}$/.test(value)) return new Date(Number(value));
  const iso = value.match(/^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2}(?::\d{2})?)/);
  if (iso) {
    const hasZone = /(Z|[+-]\d{2}:?\d{2})$/.test(value);
    return new Date(hasZone ? value.replace(' ', 'T') : `${iso[1]}T${iso[2]}Z`);
  }
  const us = value.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})\s+(\d{1,2}):(\d{2})(?::(\d{2}))?/);
  if (us) {
    const [, m, d, y, hh, mm, ss] = us;
    return new Date(Date.UTC(+y, +m - 1, +d, +hh, +mm, +(ss ?? 0)));
  }
  const parsed = new Date(value);
  return isNaN(parsed.getTime()) ? null : parsed;
}

function buildPayload(csvText, source) {
  const rows = parseCsv(csvText)
    .map(toRow)
    .filter((r) => r.location && Number.isFinite(r.lmp));
  if (!rows.length) throw new Error('No LMP rows in file');

  const intervalEnd = rows
    .map((r) => parseGmt(r.gmtIntervalEnd))
    .filter(Boolean)
    .reduce((a, b) => (a > b ? a : b), null);

  return {
    source, // 'live' | 'stale' | 'sample'
    market: 'RTBM',
    intervalMinutes: 5,
    intervalEnd: intervalEnd ? intervalEnd.toISOString() : null,
    fetchedAt: new Date().toISOString(),
    sourceUrl: 'https://portal.spp.org',
    rows: rows.map(({ gmtIntervalEnd, ...rest }) => rest),
  };
}

async function fetchLive() {
  const res = await fetch(RT_LATEST_URL, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
    headers: { Accept: 'text/csv,*/*' },
  });
  if (!res.ok) throw new Error(`SPP responded ${res.status}`);
  return buildPayload(await res.text(), 'live');
}

function samplePayload() {
  return buildPayload(fs.readFileSync(SAMPLE_FILE, 'utf8'), 'sample');
}

async function getLatestRtLmp() {
  const now = Date.now();
  if (lastGood && now - lastGood.fetchedAtMs < CACHE_MS) return lastGood.payload;

  // After a failure, don't hammer SPP (or make users wait on timeouts) for a minute.
  if (now - lastFailureMs < RETRY_AFTER_FAILURE_MS) {
    return lastGood ? { ...lastGood.payload, source: 'stale' } : samplePayload();
  }

  // Collapse concurrent requests into one upstream call.
  inFlight ??= fetchLive()
    .then((payload) => {
      lastGood = { payload, fetchedAtMs: Date.now() };
      return payload;
    })
    .catch((err) => {
      console.warn('[spp] live RTBM LMP fetch failed:', err.message);
      lastFailureMs = Date.now();
      if (lastGood) return { ...lastGood.payload, source: 'stale' };
      return samplePayload();
    })
    .finally(() => {
      inFlight = null;
    });

  return inFlight;
}

module.exports = { getLatestRtLmp, buildPayload, parseGmt };
