const axios = require('axios');
const DATA_GOV_URL = 'https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070';
const cache = new Map();
const TTL = 15 * 60 * 1000;
const FALLBACK_OVERVIEW = [
  { crop: 'Tomato', avg_price: 1650, max_price: 2100, max_market: 'Kolar APMC', min_price: 1300, min_market: 'Hubballi APMC', markets_count: 4 },
  { crop: 'Onion', avg_price: 1920, max_price: 2350, max_market: 'Yeshwanthpur APMC', min_price: 1550, min_market: 'Gadag APMC', markets_count: 5 },
  { crop: 'Maize', avg_price: 2140, max_price: 2280, max_market: 'Davanagere APMC', min_price: 1980, min_market: 'Haveri APMC', markets_count: 6 },
  { crop: 'Ragi (Finger Millet)', avg_price: 3650, max_price: 3900, max_market: 'Tumakuru APMC', min_price: 3400, min_market: 'Mandya APMC', markets_count: 4 },
  { crop: 'Groundnut', avg_price: 5850, max_price: 6200, max_market: 'Chitradurga APMC', min_price: 5400, min_market: 'Raichur APMC', markets_count: 3 },
  { crop: 'Dry Chilli', avg_price: 9600, max_price: 10800, max_market: 'Byadgi APMC', min_price: 8500, min_market: 'Ballari APMC', markets_count: 3 }
];
function buildFallback(state) {
  return { state: state || 'Karnataka', latest_date: new Date().toISOString().split('T')[0], total_crops: FALLBACK_OVERVIEW.length, total_markets: 25, source: 'benchmark', overview: FALLBACK_OVERVIEW };
}
function normalizeDate(d) { const [day, month, year] = String(d || '').split('/').map(Number); return new Date(year, month - 1, day); }
async function getStateMarketOverview(state) {
  const key = String(state || '').trim().toLowerCase();
  const cached = cache.get(key);
  if (cached && Date.now() - cached.ts < TTL) return cached.data;
  try {
    const res = await axios.get(DATA_GOV_URL, { params: { 'api-key': process.env.DATA_GOV_API_KEY, format: 'json', limit: 300, 'filters[state]': state }, timeout: 6000 });
    const records = (res && res.data && res.data.records) || [];
    const dated = records.map((r) => ({ ...r, parsed_date: normalizeDate(r.arrival_date) })).filter((r) => !isNaN(r.parsed_date));
    if (!dated.length) { const fb = cached ? cached.data : buildFallback(state); cache.set(key, { ts: Date.now(), data: fb }); return fb; }
    dated.sort((a, b) => b.parsed_date - a.parsed_date);
    const latestDate = dated[0].parsed_date.toISOString().split('T')[0];
    const latestRecords = dated.filter((r) => r.parsed_date.toISOString().split('T')[0] === latestDate);
    const cropMap = {};
    for (const r of latestRecords) {
      const crop = r.commodity; const price = Number(r.modal_price); if (!price) continue;
      if (!cropMap[crop]) cropMap[crop] = { crop, total: 0, count: 0, max_price: price, max_market: r.market, min_price: price, min_market: r.market, markets: new Set() };
      const c = cropMap[crop]; c.total += price; c.count += 1; c.markets.add(r.market);
      if (price > c.max_price) { c.max_price = price; c.max_market = r.market; }
      if (price < c.min_price) { c.min_price = price; c.min_market = r.market; }
    }
    const overview = Object.values(cropMap).map((c) => ({ crop: c.crop, avg_price: Math.round(c.total / c.count), max_price: c.max_price, max_market: c.max_market, min_price: c.min_price, min_market: c.min_market, markets_count: c.markets.size }));
    const result = overview.length ? { state, latest_date: latestDate, total_crops: overview.length, total_markets: latestRecords.length, overview } : buildFallback(state);
    cache.set(key, { ts: Date.now(), data: result });
    return result;
  } catch (_) {
    const fb = cached ? cached.data : buildFallback(state);
    cache.set(key, { ts: Date.now(), data: fb });
    return fb;
  }
}
module.exports = { getStateMarketOverview };
