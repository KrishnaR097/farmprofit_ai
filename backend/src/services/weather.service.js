const axios = require('axios');
const { DISTRICTS } = require('../data/districts');

const cache = new Map();
const LIVE_TTL = 6 * 60 * 60 * 1000;
const FALLBACK_TTL = 10 * 60 * 1000;

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const SEASON_MONTHS = {
  Kharif: ['JUN', 'JUL', 'AUG', 'SEP', 'OCT'],
  Rabi: ['NOV', 'DEC', 'JAN', 'FEB'],
  Zaid: ['MAR', 'APR', 'MAY']
};

const round1 = x => Math.round(x * 10) / 10;
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const mean = a => a.reduce((s, x) => s + x, 0) / a.length;

// Sample baseline built from the district's own typical values (used only when NASA POWER is offline).
function buildFallback(d) {
  const c = d ? d.clim : { t: 26, h: 65, r: 800 };
  const season = (dt, dh, share) => ({
    tempC: round1(c.t + dt),
    humidityPct: round1(clamp(c.h + dh, 20, 98)),
    rainfallMm: Math.round(c.r * share)
  });
  return {
    annual: { tempC: round1(c.t), humidityPct: round1(c.h), rainfallMm: Math.round(c.r) },
    seasons: {
      Kharif: season(-1.0, 12, 0.65),
      Rabi: season(-3.0, -8, 0.10),
      Zaid: season(3.5, -16, 0.25)
    },
    source: 'Sample climate baseline (NASA POWER offline)',
    live: false
  };
}

function parseLive(p) {
  const T = p.T2M, R = p.PRECTOTCORR, H = p.RH2M;
  const monthly = key => MONTHS.map(m => Number(key[m]));
  const t = monthly(T), r = monthly(R), h = monthly(H);
  if ([...t, ...r, ...h].some(x => !Number.isFinite(x) || x < -900)) throw new Error('missing values in NASA POWER response');
  const rainMm = r.map((x, i) => x * DAYS[i]);
  const seasons = {};
  Object.keys(SEASON_MONTHS).forEach(s => {
    const idx = SEASON_MONTHS[s].map(m => MONTHS.indexOf(m));
    seasons[s] = {
      tempC: round1(mean(idx.map(i => t[i]))),
      humidityPct: round1(mean(idx.map(i => h[i]))),
      rainfallMm: Math.round(idx.reduce((sum, i) => sum + rainMm[i], 0))
    };
  });
  return {
    annual: { tempC: round1(mean(t)), humidityPct: round1(mean(h)), rainfallMm: Math.round(rainMm.reduce((a, b) => a + b, 0)) },
    seasons,
    source: 'NASA POWER climatology (live)',
    live: true
  };
}

async function getClimate(districtName) {
  const hit = cache.get(districtName);
  if (hit && Date.now() < hit.expires) return hit.data;

  const d = DISTRICTS.find(x => x.name === districtName);
  let data = buildFallback(d);

  if (d) {
    try {
      const res = await axios.get('https://power.larc.nasa.gov/api/temporal/climatology/point', {
        params: { parameters: 'T2M,PRECTOTCORR,RH2M', community: 'AG', longitude: d.lon, latitude: d.lat, format: 'JSON' },
        timeout: 15000
      });
      data = parseLive(res.data.properties.parameter);
    } catch (err) {
      console.error('NASA POWER unavailable, using sample climate:', err.message);
    }
  }

  cache.set(districtName, { data, expires: Date.now() + (data.live ? LIVE_TTL : FALLBACK_TTL) });
  return data;
}

module.exports = { getClimate };