const { CROPS } = require('../data/crops');
const { DISTRICTS, DISTRICT_NAMES } = require('../data/districts');
const { getClimate } = require('./weather.service');
const { getPriceHistory } = require('./marketHistory.service');
const { forecastPrice } = require('./priceForecast.service');

const AC_TO_HA = 0.404686;
const QUINTAL_PER_TONNE = 10;
const MIN_CLIMATE_MATCH = 0.55;      // crops below this climate and soil match are filtered out
const LOCAL_MANDI_FACTOR = 1.05;     // sold at a major APMC in the same district
const FAR_MANDI_FACTOR = 0.97;       // sold through a distant APMC (transport and handling)

// "soil" is the Soil & Climate fit score (soil is 32% of it, see climateFit).
const WEIGHTS = {
  profit:   { roi: 0.35, res: 0.15, soil: 0.18, season: 0.15, water: 0.10, conf: 0.07 },
  balanced: { roi: 0.25, res: 0.25, soil: 0.17, season: 0.15, water: 0.10, conf: 0.08 },
  low_risk: { roi: 0.15, res: 0.35, soil: 0.18, season: 0.14, water: 0.10, conf: 0.08 }
};

const SOILS = ['Red Loam', 'Black Cotton', 'Alluvial', 'Sandy Loam', 'Laterite'];
const SEASONS = ['Kharif', 'Rabi', 'Zaid'];
const IRRIGATION = ['Drip', 'Sprinkler', 'Canal', 'Rainfed'];

const round = (x, d = 2) => Math.round(x * 10 ** d) / 10 ** d;
const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));

/* ---------- Climate-to-crop compatibility ---------- */
function climateFit(crop, inp, clim) {
  const s = clim.seasons[inp.season];
  const annualRain = clim.annual.rainfallMm;
  const [tLo, tHi] = crop.temp;
  const [rLo, rHi] = crop.rain;

  // Temperature: full score inside the optimal range, falls 8% per degree outside it
  const t = s.tempC;
  const tempScore = clamp(1 - 0.08 * Math.max(0, tLo - t, t - tHi), 0.15, 1);

  // Humidity: penalty only above the crop's comfortable limit; steeper for fungal/spoilage-prone crops
  const over = Math.max(0, s.humidityPct - crop.hum);
  const humScore = clamp(1 - over * (crop.fungal ? 0.035 : 0.015), 0.3, 1);

  // Rainfall: deficit is softened when the farmer irrigates; excess always hurts
  const deficit = annualRain < rLo;
  const excess = annualRain > rHi;
  let rainScore = 1;
  if (deficit) {
    const raw = clamp(annualRain / rLo, 0.2, 1);
    rainScore = inp.irrigationType === 'Rainfed' ? raw : 0.8 + 0.2 * raw;
  } else if (excess) {
    rainScore = clamp(rHi / annualRain, 0.35, 1);
  }

  // Hard floor: irrigation cannot rescue a rain-loving crop (e.g. arecanut, pepper) in a very dry district
  const rainTooLow = annualRain < 0.6 * rLo;

  const soilOk = crop.soils.includes(inp.soilType);
  const soilScore = soilOk ? 1 : 0.45;

  const match = 0.28 * tempScore + 0.20 * humScore + 0.20 * rainScore + 0.32 * soilScore;

  const flags = [];
  if (t > tHi + 2) flags.push('heat');
  if (t < tLo - 2) flags.push('cold');
  if (over > 0 && (crop.fungal || over > 10)) flags.push('humid');
  if (rainTooLow || (deficit && inp.irrigationType === 'Rainfed')) flags.push('dry');
  if (annualRain > rHi * 1.3) flags.push('wet');
  if (!soilOk) flags.push('soil');

  return {
    match: round(match, 3),
    matchPct: Math.round(match * 100),
    tempPct: Math.round(tempScore * 100),
    humPct: Math.round(humScore * 100),
    rainPct: Math.round(rainScore * 100),
    soilPct: Math.round(soilScore * 100),
    tempOpt: crop.temp,
    humMax: crop.hum,
    rainOpt: crop.rain,
    localTemp: s.tempC,
    localHum: s.humidityPct,
    soilOk,
    rainTooLow,
    flags,
    yieldFactor: round(0.7 + 0.3 * match, 3)   // poor climate fit can cut yield by up to 30%
  };
}

/* ---------- One financial scenario ---------- */
// pm = price multiplier, ym = yield multiplier, cm = cost multiplier, yf = climate yield factor
function scenario(crop, ha, yf, harvestPrice, pm, ym, cm) {
  const prodQ = crop.yld * QUINTAL_PER_TONNE * ha * ym * yf;
  const priceQ = harvestPrice * pm;
  const revenue = prodQ * priceQ;
  const cost = crop.cost * ha * cm;
  const profit = revenue - cost;
  return {
    productionQuintal: round(prodQ),
    productionTonne: round(prodQ / QUINTAL_PER_TONNE),
    yieldQPerHa: round(crop.yld * QUINTAL_PER_TONNE * ym * yf, 1),
    pricePerQuintal: Math.round(priceQ),
    revenue: Math.round(revenue),
    cost: Math.round(cost),
    profit: Math.round(profit),
    roiPercent: cost ? round((profit / cost) * 100, 1) : 0,
    breakEvenPerQuintal: prodQ ? Math.round(cost / prodQ) : 0
  };
}

function evaluate(crop, inp, ha, clim) {
  const live = clim.live;
  const history = getPriceHistory(crop);
  const mk = forecastPrice(history, crop);
  const cf = climateFit(crop, inp, clim);

  const seasonOk = crop.seasons.includes(inp.season);
  const waterOk = crop.irrigation.includes(inp.irrigationType);
  const season = seasonOk ? 1 : 0.4;
  const water = waterOk ? 1 : 0.5;

  // Local APMC mandi: a major mandi in the farmer's own district pays more and saves transport
  const localMandi = crop.hubs.includes(inp.district);
  const mandiFactor = localMandi ? LOCAL_MANDI_FACTOR : FAR_MANDI_FACTOR;
  const mandi = {
    hub: localMandi ? inp.district : (crop.hubs[0] || 'Bengaluru Urban'),
    local: localMandi,
    advantagePct: round((mandiFactor - 1) * 100, 1),
    pricePerQuintal: Math.round(mk.harvestPrice * mandiFactor)
  };

  const hp = mk.harvestPrice;
  const expected = scenario(crop, ha, cf.yieldFactor, hp, mandiFactor, 1, 1);
  const pessimistic = scenario(crop, ha, cf.yieldFactor, hp, mandiFactor * (1 - mk.cv), 0.85, 1.10);
  const optimistic = scenario(crop, ha, cf.yieldFactor, hp, mandiFactor * (1 + 0.8 * mk.cv), 1.10, 0.95);

  const withinBudget = expected.cost <= inp.budget;
  const budgetPct = Math.min(100, Math.round((expected.cost / inp.budget) * 100));
  const climateOk = cf.match >= MIN_CLIMATE_MATCH && !cf.rainTooLow;
  const feasible = cf.soilOk && seasonOk && waterOk && withinBudget && climateOk;

  const downside = expected.profit !== 0 ? pessimistic.profit / Math.abs(expected.profit) : 0;
  const criteria = {
    roi: round(clamp((expected.roiPercent + 20) / 140), 3),
    // share of expected profit that survives the pessimistic scenario (0 = wiped out, 1 = unaffected)
    resilience: round(clamp(downside), 3),
    soil: cf.match,
    season,
    water,
    confidence: round(crop.conf * (live ? 1 : 0.8), 3)
  };
  const w = WEIGHTS[inp.objective];
  const score = round(
    criteria.roi * w.roi + criteria.resilience * w.res + criteria.soil * w.soil +
    season * w.season + water * w.water + criteria.confidence * w.conf, 4
  );
  const riskLevel = pessimistic.profit < 0 ? 'High' : criteria.resilience < 0.5 ? 'Medium' : 'Low';

  const series = {
    labels: history.map(h => h.label).concat(mk.forecast.map(f => f.label)),
    history: history.map(h => h.price).concat(Array(mk.forecast.length).fill(null)),
    forecast: Array(history.length - 1).fill(null)
      .concat([history[history.length - 1].price], mk.forecast.map(f => f.price))
  };

  return {
    id: crop.id,
    name: crop.name,
    cat: crop.cat,
    feasible,
    withinBudget,
    budgetPct,
    score,
    riskLevel,
    criteria,
    checks: { soilOk: cf.soilOk, seasonOk, waterOk, withinBudget, climateOk },
    climate: cf,
    mandi,
    expected,
    scenarios: { pessimistic, expected, optimistic },
    market: {
      harvestPricePerQuintal: mk.harvestPrice,
      volatility: mk.cv,
      bestSellMonth: mk.bestSellMonth,
      sowMonths: crop.sow,
      harvestMonths: crop.harvest,
      perishable: crop.perish
    },
    pro: crop.pro,
    con: crop.con,
    series
  };
}

function deltaVs(alt, trad) {
  return {
    profit: alt.expected.profit - trad.expected.profit,
    roiPct: round(alt.expected.roiPercent - trad.expected.roiPercent, 1),
    breakEven: alt.expected.breakEvenPerQuintal - trad.expected.breakEvenPerQuintal,
    pessimisticProfit: alt.scenarios.pessimistic.profit - trad.scenarios.pessimistic.profit,
    downsidePts: round((alt.criteria.resilience - trad.criteria.resilience) * 100, 1),
    matchPts: alt.climate.matchPct - trad.climate.matchPct,
    yieldQ: round(alt.expected.yieldQPerHa - trad.expected.yieldQPerHa, 1)
  };
}

function getOptions() {
  return {
    districts: DISTRICTS.map(d => ({ name: d.name, kn: d.kn, zone: d.zone, soil: d.soil, trad: d.trad })),
    soils: SOILS,
    seasons: SEASONS,
    irrigationTypes: IRRIGATION,
    objectives: Object.keys(WEIGHTS),
    crops: CROPS.map(c => ({
      id: c.id, name: c.name, kn: c.kn, cat: c.cat, hort: c.hort, perish: c.perish,
      yld: c.yld, price: c.price, cost: c.cost, soils: c.soils, seasons: c.seasons, irrigation: c.irrigation,
      sow: c.sow, harvest: c.harvest, temp: c.temp, hum: c.hum, rain: c.rain, pro: c.pro, con: c.con
    }))
  };
}

async function recommendCrops(raw = {}) {
  const district = DISTRICTS.find(d => d.name === raw.district) || DISTRICTS.find(d => d.name === 'Bengaluru Rural');
  const inp = {
    district: district.name,
    landArea: Number(raw.landArea) > 0 ? Number(raw.landArea) : 2,
    areaUnit: raw.areaUnit === 'ha' ? 'ha' : 'acre',
    soilType: SOILS.includes(raw.soilType) ? raw.soilType : district.soil,
    irrigationType: IRRIGATION.includes(raw.irrigationType) ? raw.irrigationType : 'Drip',
    budget: Number(raw.budget) > 0 ? Number(raw.budget) : 250000,
    season: SEASONS.includes(raw.season) ? raw.season : 'Kharif',
    traditionalCrop: String(raw.traditionalCrop || district.trad[0]).toLowerCase(),
    objective: WEIGHTS[raw.objective] ? raw.objective : 'balanced'
  };

  const ha = round(inp.areaUnit === 'ha' ? inp.landArea : inp.landArea * AC_TO_HA, 4);
  const clim = await getClimate(inp.district);

  const evaluated = CROPS.map(c => evaluate(c, inp, ha, clim));
  const feasibleList = evaluated.filter(x => x.feasible).sort((a, b) => b.score - a.score);
  const budgetList = evaluated.filter(x => x.withinBudget).sort((a, b) => b.score - a.score);
  const relaxed = feasibleList.length < 3;
  const pool = relaxed
    ? [...feasibleList, ...budgetList.filter(a => !feasibleList.some(b => b.id === a.id))].sort((a, b) => b.score - a.score)
    : feasibleList;
  const top = pool.slice(0, 4);
  const topPick = top[0] || null;

  const trad = evaluated.find(x => x.id === inp.traditionalCrop) ||
    evaluated.find(x => x.id === district.trad[0]) || evaluated[0];

  // District alternatives: feasible crops that are NOT the district's traditional crops.
  // Prefer those that beat the farmer's traditional crop on net profit.
  const notTraditional = feasibleList.filter(x => !district.trad.includes(x.id) && x.id !== trad.id);
  const better = notTraditional.filter(x => x.expected.profit > trad.expected.profit);
  const altPool = better.length ? better : notTraditional;
  const alternatives = altPool.slice(0, 4).map(x => ({
    crop: x,
    outperforms: x.expected.profit > trad.expected.profit,
    delta: deltaVs(x, trad)
  }));

  const season = clim.seasons[inp.season];

  return {
    input: { ...inp, areaHa: ha },
    district: { name: district.name, zone: district.zone, soil: district.soil, trad: district.trad },
    source: {
      weather: clim.source,
      market: 'Monthly modal price history (sample AGMARKNET-format data; live feed planned)',
      live: clim.live
    },
    climate: {
      annual: clim.annual,
      season: { name: inp.season, ...season },
      live: clim.live
    },
    totalEvaluated: evaluated.length,
    feasibleCount: feasibleList.length,
    relaxed,
    topRecommendations: top,
    // kept for the charts page
    traditionalCropComparison: {
      crop: trad,
      topPick,
      netProfitDifference: topPick ? topPick.expected.profit - trad.expected.profit : 0,
      roiDifferencePercent: topPick ? round(topPick.expected.roiPercent - trad.expected.roiPercent, 1) : 0,
      riskDifferencePoints: topPick ? round((topPick.criteria.resilience - trad.criteria.resilience) * 100, 1) : 0
    },
    // climate-adjusted side-by-side: traditional crop vs up to 3 climate-matched alternatives
    comparison: {
      traditional: trad,
      alternatives: alternatives.slice(0, 3).map(a => ({ crop: a.crop, delta: a.delta }))
    },
    alternatives
  };
}

module.exports = { getOptions, recommendCrops };