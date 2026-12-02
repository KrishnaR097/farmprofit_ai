const { MONTHS } = require('./marketHistory.service');

const mean = a => a.reduce((s, x) => s + x, 0) / a.length;

function forecastPrice(history, crop, horizon = 12) {
  const avg = mean(history.map(h => h.price));

  // 1) Seasonal index per calendar month = (mean price of that month) / (overall mean)
  const sum = Array(12).fill(0);
  const cnt = Array(12).fill(0);
  history.forEach(h => { sum[h.month] += h.price; cnt[h.month] += 1; });
  const seasonal = sum.map((s, m) => (cnt[m] ? s / cnt[m] / avg : 1));

  // 2) Linear trend on de-seasonalised prices: y = intercept + slope * t
  const y = history.map(h => h.price / seasonal[h.month]);
  const n = y.length;
  const tm = (n - 1) / 2;
  const ym = mean(y);
  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i++) { num += (i - tm) * (y[i] - ym); den += (i - tm) ** 2; }
  const slope = den ? num / den : 0;
  const intercept = ym - slope * tm;

  // 3) Forecast the next `horizon` months, starting from the current month
  const now = new Date();
  const forecast = [];
  for (let k = 0; k < horizon; k++) {
    const d = new Date(now.getFullYear(), now.getMonth() + k, 1);
    const m = d.getMonth();
    const price = Math.max(1, Math.round((intercept + slope * (n + k)) * seasonal[m]));
    forecast.push({ month: m, label: MONTHS[m] + ' ' + d.getFullYear(), price });
  }

  // 4) Harvest-window price = average forecast over the crop's harvest months
  const harvestIdx = crop.harvest.map(x => MONTHS.indexOf(x));
  const harvestRows = forecast.filter(f => harvestIdx.includes(f.month));
  const used = harvestRows.length ? harvestRows : forecast;
  const harvestPrice = Math.round(mean(used.map(f => f.price)));

  // 5) Volatility (coefficient of variation) drives the risk scenarios
  const sd = Math.sqrt(mean(history.map(h => (h.price - avg) ** 2)));
  const cv = Math.min(0.5, Math.max(0.05, sd / avg));

  const best = forecast.reduce((a, b) => (b.price > a.price ? b : a));

  return {
    harvestPrice,
    cv: Math.round(cv * 1000) / 1000,
    forecast,
    bestSellMonth: best.label,
    slope
  };
}

module.exports = { forecastPrice };