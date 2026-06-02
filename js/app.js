/* app.js — orquestador principal, carga JSONs desde /data/ */

const App = (() => {
  let weeks = [];
  let selectedKey = null;
  let atlCtl = [];
  let currentTab = 'dashboard';

  // Lee el índice de semanas desde data/index.json
  // Si no existe, intenta descubrir archivos por convención de nombre
  async function loadAllWeeks() {
    document.getElementById('weeks-count').innerHTML = '<span class="spinner"></span>Cargando...';
    Charts.destroyAll();

    let filenames = [];

    // Intenta leer data/index.json primero
    try {
      const res = await fetch('data/index.json');
      if (res.ok) {
        const idx = await res.json();
        filenames = idx.files || [];
        const contestFiles = idx.contests || [];
        await Contests.loadContests(contestFiles);
        Contests.renderContestList();
      }
    } catch (_) {}

    // Si no hay index, muestra ayuda
    if (filenames.length === 0) {
      UI.showMain(false);
      UI.setWeeksCount(0);

      const hint = document.querySelector('.server-hint');
      if (hint) {
        hint.style.display = 'block';
        hint.innerHTML = `
          <strong>Para cargar datos localmente</strong>, crea <code>data/index.json</code> listando tus archivos:
          <pre style="margin-top:8px;font-size:12px;background:rgba(0,0,0,0.06);padding:8px;border-radius:4px;overflow:auto">{
  "files": [
    "strava_2026-05-25_2026-05-31.json",
    "strava_2026-06-01_2026-06-07.json"
  ]
}</pre>
          O inicia un servidor local con <code>npx serve .</code> y usa el script <code>scripts/build-index.js</code>.
        `;
      }
      return;
    }

    const loaded = [];
    await Promise.all(filenames.map(async fname => {
      try {
        const res = await fetch('data/' + fname);
        if (!res.ok) return;
        const data = await res.json();
        if (data.meta && data.weekly_summary) {
          loaded.push(Analytics.processJSON(data));
        }
      } catch (_) {}
    }));

    weeks = loaded.sort((a, b) => a.from.localeCompare(b.from));
    atlCtl = Analytics.computeATLCTL(weeks);

    if (weeks.length === 0) {
      UI.showMain(false);
      UI.setWeeksCount(0);
      return;
    }

    UI.setWeeksCount(weeks.length);
    UI.showMain(true);

    if (!selectedKey || !weeks.find(w => w.key === selectedKey)) {
      selectedKey = weeks[weeks.length - 1].key;
    }

    renderAll();
  }

  function selectWeek(key) {
    selectedKey = key;
    renderAll();
  }

  function renderAll() {
    const week = weeks.find(w => w.key === selectedKey);
    if (!week) return;

    const atlCtlEntry = atlCtl.find(x => x.key === selectedKey);
    const alerts = Analytics.generateAlerts(week, atlCtlEntry);

    UI.renderWeeksList(weeks, selectedKey);
    UI.setWeekDetailTitle(week);
    UI.renderSummaryCards(week, atlCtlEntry);
    UI.renderDiscCards(week);
    UI.renderAlerts(alerts);

    UI.showTrends(weeks.length >= 2);
    if (weeks.length >= 2) {
      Charts.renderAll(weeks, atlCtl);
    }
  }

  // Arranca
  document.addEventListener('DOMContentLoaded', loadAllWeeks);

  function switchTab(tab) {
    currentTab = tab;
    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === tab);
    });
    document.getElementById('tab-dashboard').style.display = tab === 'dashboard' ? '' : 'none';
    document.getElementById('tab-contests').style.display = tab === 'contests' ? '' : 'none';
  }

  return { selectWeek, loadAllWeeks, switchTab };
})();
