const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function hashString(s) {
  let h = 2166136261;
  for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

function rng(seed) {
  let s = seed || 1;
  return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
}

// Monthly modal price history (Rs/quintal) for the last `months` months.
// Real feed hook: replace the body with an AGMARKNET fetch that returns the same shape.
function getPriceHistory(crop, months = 36) {
  const base = crop.price / 10; // Rs/tonne -> Rs/quintal
  const rand = rng(hashString(crop.id));
  const peak = MONTHS.indexOf(crop.peak);
  const now = new Date();
  const rows = [];
  for (let i = months; i >= 1; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const m = d.getMonth();
    const seasonal = 1 + 0.12 * Math.cos((2 * Math.PI * (m - peak)) / 12);
    const drift = 1 + 0.004 * (months - i);
    const noise = 1 + crop.vol * (rand() * 2 - 1);
    rows.push({
      t: months - i,
      month: m,
      label: MONTHS[m] + ' ' + d.getFullYear(),
      price: Math.max(1, Math.round(base * seasonal * drift * noise))
    });
  }
  return rows;
}

module.exports = { getPriceHistory, MONTHS };