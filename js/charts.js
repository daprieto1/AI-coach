/* charts.js — gestión de gráficas con Chart.js */

const Charts = (() => {
  const instances = {};
  const isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const textColor = isDark ? '#aaaaaa' : '#666666';
  const gridColor = isDark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.06)';

  function destroy(id) {
    if (instances[id]) { instances[id].destroy(); delete instances[id]; }
  }

  function destroyAll() {
    Object.keys(instances).forEach(destroy);
  }

  function trendChart(weeks, atlCtl) {
    destroy('trendChart');
    const labels = weeks.map(w => Analytics.fmtShortDate(w.from));
    instances['trendChart'] = new Chart(document.getElementById('trendChart'), {
      type: 'line',
      data: {
        labels,
        datasets: [
          { label: 'CTL', data: atlCtl.map(x => x.ctl), borderColor: '#185FA5', backgroundColor: 'transparent', tension: 0.35, pointRadius: 4, pointBackgroundColor: '#185FA5', borderDash: [] },
          { label: 'ATL', data: atlCtl.map(x => x.atl), borderColor: '#A32D2D', backgroundColor: 'transparent', tension: 0.35, pointRadius: 4, pointBackgroundColor: '#A32D2D', borderDash: [5, 3] },
          { label: 'TSB', data: atlCtl.map(x => x.tsb), borderColor: '#2d7a3a', backgroundColor: 'transparent', tension: 0.35, pointRadius: 4, pointBackgroundColor: '#2d7a3a', borderDash: [2, 2] },
        ]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false }, tooltip: { mode: 'index', intersect: false } },
        scales: {
          x: { ticks: { color: textColor, font: { size: 11 } }, grid: { display: false } },
          y: { ticks: { color: textColor, font: { size: 11 } }, grid: { color: gridColor } }
        }
      }
    });
  }

  function volChart(weeks) {
    destroy('volChart');
    const labels = weeks.map(w => Analytics.fmtShortDate(w.from));
    instances['volChart'] = new Chart(document.getElementById('volChart'), {
      type: 'bar',
      data: {
        labels,
        datasets: [
          { label: 'Nado', data: weeks.map(w => Math.round(w.swim.km * 10) / 10), backgroundColor: '#185FA5', stack: 'v' },
          { label: 'Bici', data: weeks.map(w => Math.round(w.bike.km)),             backgroundColor: '#2d7a3a', stack: 'v' },
          { label: 'Run',  data: weeks.map(w => Math.round(w.run.km * 10) / 10),   backgroundColor: '#c47a10', stack: 'v' },
        ]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false }, tooltip: { mode: 'index', intersect: false } },
        scales: {
          x: { stacked: true, ticks: { color: textColor, font: { size: 11 } }, grid: { display: false } },
          y: { stacked: true, ticks: { color: textColor, font: { size: 11 } }, grid: { color: gridColor }, beginAtZero: true }
        }
      }
    });
  }

  function sufferChart(weeks) {
    destroy('sufferChart');
    const labels = weeks.map(w => Analytics.fmtShortDate(w.from));
    instances['sufferChart'] = new Chart(document.getElementById('sufferChart'), {
      type: 'line',
      data: {
        labels,
        datasets: [{ label: 'Suffer score', data: weeks.map(w => w.suffer), borderColor: '#7a7a7a', backgroundColor: 'transparent', tension: 0.3, pointRadius: 4, pointBackgroundColor: '#7a7a7a' }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { ticks: { color: textColor, font: { size: 11 } }, grid: { display: false } },
          y: { ticks: { color: textColor, font: { size: 11 } }, grid: { color: gridColor }, beginAtZero: true }
        }
      }
    });
  }

  function paceChart(weeks) {
    destroy('paceChart');
    const labels = weeks.map(w => Analytics.fmtShortDate(w.from));
    const target = 4 + 10 / 60; // 4:10 /km
    instances['paceChart'] = new Chart(document.getElementById('paceChart'), {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'Pace promedio',
            data: weeks.map(w => w.run.avg_pace ? Math.round(w.run.avg_pace * 100) / 100 : null),
            borderColor: '#c47a10', backgroundColor: 'transparent', tension: 0.3,
            pointRadius: 4, pointBackgroundColor: '#c47a10', spanGaps: true
          },
          {
            label: 'Objetivo 4:10',
            data: weeks.map(() => target),
            borderColor: '#A32D2D', backgroundColor: 'transparent',
            borderDash: [4, 3], pointRadius: 0, tension: 0
          }
        ]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { ticks: { color: textColor, font: { size: 11 } }, grid: { display: false } },
          y: {
            ticks: {
              color: textColor, font: { size: 11 },
              callback: v => {
                const m = Math.floor(v);
                const s = Math.round((v - m) * 60);
                return m + ':' + String(s).padStart(2, '0');
              }
            },
            grid: { color: gridColor },
            reverse: true
          }
        }
      }
    });
  }

  function swimChart(weeks) {
    destroy('swimChart');
    const labels = weeks.map(w => Analytics.fmtShortDate(w.from));
    instances['swimChart'] = new Chart(document.getElementById('swimChart'), {
      type: 'bar',
      data: {
        labels,
        datasets: [
          { label: 'km nadados', data: weeks.map(w => Math.round(w.swim.km * 100) / 100), backgroundColor: '#185FA5' },
          { label: 'Objetivo 10 km', data: weeks.map(() => 10), type: 'line', borderColor: '#185FA5', backgroundColor: 'transparent', borderDash: [4, 3], pointRadius: 0 }
        ]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { ticks: { color: textColor, font: { size: 11 } }, grid: { display: false } },
          y: { ticks: { color: textColor, font: { size: 11 } }, grid: { color: gridColor }, beginAtZero: true }
        }
      }
    });
  }

  function renderAll(weeks, atlCtl) {
    if (weeks.length < 2) return;
    trendChart(weeks, atlCtl);
    volChart(weeks);
    sufferChart(weeks);
    paceChart(weeks);
    swimChart(weeks);
  }

  return { renderAll, destroyAll };
})();
