/* FarmProfit AI dashboard charts (Chart.js 4). Exposes window.renderDashboard. */
(function () {
  const L = {
    en: {
      trad: 'Traditional', cost: 'Cultivation cost', rev: 'Gross revenue', net: 'Net profit', costY: 'Rs.',
      costTitle: 'Profit vs cost: top crops vs your traditional crop',
      rangeTitle: 'Scenario profit range (pessimistic to optimistic, expected marked)',
      exp: 'Expected', pess: 'Pessimistic', opt: 'Optimistic',
      trendTitle: 'Mandi price trend and forecast, top crop (Rs./quintal)', hist: 'Historical', fc: 'Forecast',
      radarTitle: 'Why the top crop scored high (0 to 1)',
      crit: ['ROI', 'Downside resilience', 'Soil & climate', 'Season', 'Water', 'Data confidence']
    },
    kn: {
      trad: 'ಸಾಂಪ್ರದಾಯಿಕ', cost: 'ಬೇಸಾಯ ವೆಚ್ಚ', rev: 'ಒಟ್ಟು ಆದಾಯ', net: 'ನಿವ್ವಳ ಲಾಭ', costY: 'ರೂ.',
      costTitle: 'ಲಾಭ vs ವೆಚ್ಚ: ಉನ್ನತ ಬೆಳೆಗಳು vs ನಿಮ್ಮ ಸಾಂಪ್ರದಾಯಿಕ ಬೆಳೆ',
      rangeTitle: 'ಸನ್ನಿವೇಶವಾರು ಲಾಭ ವ್ಯಾಪ್ತಿ (ಕೆಟ್ಟದರಿಂದ ಉತ್ತಮದವರೆಗೆ, ನಿರೀಕ್ಷಿತ ಗುರುತಿಸಲಾಗಿದೆ)',
      exp: 'ನಿರೀಕ್ಷಿತ', pess: 'ಕೆಟ್ಟ', opt: 'ಉತ್ತಮ',
      trendTitle: 'ಮಂಡಿ ಬೆಲೆ ಪ್ರವೃತ್ತಿ ಮತ್ತು ಮುನ್ಸೂಚನೆ, ಉನ್ನತ ಬೆಳೆ (ರೂ./ಕ್ವಿಂಟಲ್)',
      hist: 'ಐತಿಹಾಸಿಕ', fc: 'ಮುನ್ಸೂಚನೆ',
      radarTitle: 'ಉನ್ನತ ಬೆಳೆಗೆ ಅಂಕ ಏಕೆ ಹೆಚ್ಚು (0 ರಿಂದ 1)',
      crit: ['ROI', 'ಅಪಾಯ ತಡೆತ', 'ಮಣ್ಣು ಮತ್ತು ಹವಾಮಾನ', 'ಋತು', 'ನೀರು', 'ದತ್ತಾಂಶ ವಿಶ್ವಾಸ']
    }
  };
  const instances = {};
  function draw(id, config) {
    const el = document.getElementById(id);
    if (!el || !window.Chart) return;
    if (instances[id]) instances[id].destroy();
    instances[id] = new Chart(el, config);
  }
  window.renderDashboard = function (d, lang, nameOf) {
    if (!d || !d.topRecommendations || !d.topRecommendations.length) return;
    const T = L[lang] || L.en;
    const nm = id => (nameOf ? nameOf(id) : id);
    const top = d.topRecommendations;
    const trad = d.traditionalCropComparison.crop;
    const showCrops = [trad].concat(top.filter(x => x.id !== trad.id));
    // 1) Profit vs cost (top crops vs traditional)
    draw('chartCost', {
      type: 'bar',
      data: {
        labels: showCrops.map(x => nm(x.id) + (x.id === trad.id ? ' (' + T.trad + ')' : '')),
        datasets: [
          { label: T.cost, data: showCrops.map(x => x.expected.cost), backgroundColor: '#f59e0b' },
          { label: T.rev, data: showCrops.map(x => x.expected.revenue), backgroundColor: '#3b82f6' },
          { label: T.net, data: showCrops.map(x => x.expected.profit), backgroundColor: '#16a34a' }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { title: { display: true, text: T.costTitle } },
        scales: { y: { ticks: { callback: v => T.costY + ' ' + Number(v).toLocaleString('en-IN') } } }
      }
    });
    // 2) Scenario range: floating bar from pessimistic to optimistic, expected marked
    draw('chartRange', {
      type: 'bar',
      data: {
        labels: top.map(x => nm(x.id)),
        datasets: [
          {
            type: 'bar',
            label: T.pess + ' to ' + T.opt,
            data: top.map(x => [x.scenarios.pessimistic.profit, x.scenarios.optimistic.profit]),
            backgroundColor: 'rgba(22,163,74,0.35)',
            borderColor: '#166534',
            borderWidth: 1
          },
          {
            type: 'line',
            label: T.exp,
            data: top.map(x => x.scenarios.expected.profit),
            showLine: false,
            pointStyle: 'rectRot',
            pointRadius: 7,
            pointBackgroundColor: '#14532d',
            borderColor: '#14532d'
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { title: { display: true, text: T.rangeTitle } },
        scales: { y: { ticks: { callback: v => T.costY + ' ' + Number(v).toLocaleString('en-IN') } } }
      }
    });
    // 3) Historical and forecast price trend for the top crop
    const s = top[0].series;
    draw('chartTrend', {
      type: 'line',
      data: {
        labels: s.labels,
        datasets: [
          { label: T.hist, data: s.history, borderColor: '#166534', backgroundColor: '#166534', pointRadius: 2, tension: 0.25 },
          { label: T.fc, data: s.forecast, borderColor: '#f59e0b', borderDash: [6, 4], pointRadius: 2, tension: 0.25 }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { title: { display: true, text: T.trendTitle } },
        scales: { x: { ticks: { maxTicksLimit: 12 } } }
      }
    });
    // 4) Six-criteria radar: top crop vs traditional
    const crit = c => [c.criteria.roi, c.criteria.resilience, c.criteria.soil, c.criteria.season, c.criteria.water, c.criteria.confidence];
    draw('chartRadar', {
      type: 'radar',
      data: {
        labels: T.crit,
        datasets: [
          { label: nm(top[0].id), data: crit(top[0]), borderColor: '#166534', backgroundColor: 'rgba(22,101,52,0.2)' },
          { label: nm(trad.id) + ' (' + T.trad + ')', data: crit(trad), borderColor: '#f59e0b', backgroundColor: 'rgba(245,158,11,0.15)' }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: { r: { min: 0, max: 1, ticks: { stepSize: 0.25 } } },
        plugins: { title: { display: true, text: T.radarTitle } }
      }
    });
  };
})();