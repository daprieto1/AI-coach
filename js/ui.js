/* ui.js — renderizado del DOM */

const UI = (() => {

  function renderWeeksList(weeks, selectedKey, onSelect) {
    const container = document.getElementById('weeks-list');
    container.innerHTML = weeks.map(w => {
      const isActive = w.key === selectedKey;
      return `
        <div class="week-row ${isActive ? 'active' : ''}" onclick="App.selectWeek('${w.key}')">
          <div class="week-row-info">
            <div class="week-row-date">${Analytics.fmtDate(w.from, w.to)}</div>
            <div class="week-row-stats">${w.activities} actividades · ${Math.round(w.distance)} km · ${(w.time_min / 60).toFixed(1)} h · TSS ~${w.tss_est}</div>
          </div>
          <div class="week-badges">
            <span class="badge badge-swim">${w.swim.km.toFixed(1)} km</span>
            <span class="badge badge-bike">${Math.round(w.bike.km)} km</span>
            <span class="badge badge-run">${w.run.km.toFixed(1)} km</span>
          </div>
        </div>`;
    }).join('');
  }

  function renderSummaryCards(week, atlCtlEntry) {
    const tsb = atlCtlEntry ? atlCtlEntry.tsb : null;
    const tsbColor = tsb === null ? '' : tsb > 5 ? '#2d7a3a' : tsb < -10 ? '#A32D2D' : '#c47a10';
    const tsbLabel = tsb === null ? '—' : tsb > 5 ? 'Fresco' : tsb < -10 ? 'Fatigado' : 'Neutro';

    document.getElementById('summary-cards').innerHTML = `
      <div class="mcard">
        <div class="mcard-label">Distancia total</div>
        <div class="mcard-value">${Math.round(week.distance)}<span> km</span></div>
        <div class="mcard-sub">${(week.time_min / 60).toFixed(1)} h en movimiento</div>
      </div>
      <div class="mcard">
        <div class="mcard-label">TSS estimado</div>
        <div class="mcard-value">${week.tss_est}</div>
        <div class="mcard-sub">${week.activities} actividades · ${Math.round(week.elevation)} m desnivel</div>
      </div>
      <div class="mcard">
        <div class="mcard-label">TSB (forma)</div>
        <div class="mcard-value" style="color:${tsbColor}">${tsb !== null ? (tsb > 0 ? '+' : '') + tsb : '—'}</div>
        <div class="mcard-sub">${tsbLabel} — CTL ${atlCtlEntry ? atlCtlEntry.ctl : '—'} / ATL ${atlCtlEntry ? atlCtlEntry.atl : '—'}</div>
      </div>
      <div class="mcard">
        <div class="mcard-label">Bricks</div>
        <div class="mcard-value" style="color:${week.bricks === 0 ? '#A32D2D' : '#2d7a3a'}">${week.bricks}</div>
        <div class="mcard-sub">${week.bricks === 0 ? 'Sin transición bici→run' : 'Transición bici→run detectada'}</div>
      </div>
    `;
  }

  function renderDiscCards(week) {
    const p = Analytics.fmtPace;
    const swimNote = week.swim.km < 10
      ? { cls: 'alert-warn', txt: '⚠ Por debajo del objetivo (≥10 km/sem)' }
      : { cls: 'alert-success', txt: '✓ Volumen de natación adecuado' };
    const runNote = week.run.avg_pace && week.run.avg_pace <= 4.25
      ? { cls: 'alert-success', txt: '✓ Dentro del objetivo 4:10–4:15 /km' }
      : { cls: 'alert-warn', txt: '⚡ Por encima del pace objetivo de carrera' };

    document.getElementById('disc-grid').innerHTML = `
      <div class="disc-card">
        <div class="disc-header">
          <div class="disc-icon" style="background:#E6F1FB">🏊</div>
          <div><div class="disc-name">Natación</div><div class="disc-count">${week.swim.count} sesiones</div></div>
        </div>
        <div class="disc-stat"><span class="disc-stat-label">Volumen</span><span class="disc-stat-value">${week.swim.km.toFixed(2)} km</span></div>
        <div class="disc-stat"><span class="disc-stat-label">Tiempo</span><span class="disc-stat-value">${Math.round(week.swim.min)} min</span></div>
        <div class="disc-stat"><span class="disc-stat-label">Pace /100m</span><span class="disc-stat-value">${week.swim.pace_100m ? p(week.swim.pace_100m) : '—'}</span></div>
        <div class="disc-stat"><span class="disc-stat-label">Suffer score</span><span class="disc-stat-value">${week.swim.suffer}</span></div>
        <div class="disc-note alert-box ${swimNote.cls}">${swimNote.txt}</div>
      </div>

      <div class="disc-card">
        <div class="disc-header">
          <div class="disc-icon" style="background:#EAF3DE">🚴</div>
          <div><div class="disc-name">Ciclismo</div><div class="disc-count">${week.bike.count} sesiones</div></div>
        </div>
        <div class="disc-stat"><span class="disc-stat-label">Distancia</span><span class="disc-stat-value">${Math.round(week.bike.km)} km</span></div>
        <div class="disc-stat"><span class="disc-stat-label">Tiempo</span><span class="disc-stat-value">${Math.round(week.bike.min)} min</span></div>
        <div class="disc-stat"><span class="disc-stat-label">Desnivel</span><span class="disc-stat-value">${Math.round(week.bike.elev)} m</span></div>
        <div class="disc-stat"><span class="disc-stat-label">Suffer score</span><span class="disc-stat-value">${week.bike.suffer}</span></div>
        <div class="disc-note alert-box alert-info">Preparación para curso con desnivel en Barranquilla</div>
      </div>

      <div class="disc-card">
        <div class="disc-header">
          <div class="disc-icon" style="background:#FAEEDA">🏃</div>
          <div><div class="disc-name">Carrera</div><div class="disc-count">${week.run.count} sesiones</div></div>
        </div>
        <div class="disc-stat"><span class="disc-stat-label">Volumen</span><span class="disc-stat-value">${week.run.km.toFixed(2)} km</span></div>
        <div class="disc-stat"><span class="disc-stat-label">Tiempo</span><span class="disc-stat-value">${Math.round(week.run.min)} min</span></div>
        <div class="disc-stat"><span class="disc-stat-label">Pace medio</span><span class="disc-stat-value">${p(week.run.avg_pace)}</span></div>
        <div class="disc-stat"><span class="disc-stat-label">Suffer score</span><span class="disc-stat-value">${week.run.suffer}</span></div>
        <div class="disc-note alert-box ${runNote.cls}">${runNote.txt}</div>
      </div>
    `;
  }

  function renderAlerts(alerts) {
    const el = document.getElementById('alerts-section');
    if (!alerts.length) { el.innerHTML = ''; return; }
    el.innerHTML = `<hr class="divider"><div class="alerts-section">` +
      alerts.map(a => `
        <div class="alert-box alert-${a.type}">
          <span class="alert-icon">${a.type === 'danger' ? '⚠' : a.type === 'warn' ? '⚡' : a.type === 'success' ? '✓' : 'ℹ'}</span>
          <span>${a.text}</span>
        </div>`).join('') +
      `</div>`;
  }

  function setWeekDetailTitle(week) {
    document.getElementById('week-detail-title').textContent =
      'Semana seleccionada — ' + Analytics.fmtDate(week.from, week.to);
  }

  function showMain(show) {
    document.getElementById('main-content').style.display = show ? 'block' : 'none';
    document.getElementById('no-data').style.display = show ? 'none' : 'block';
  }

  function showTrends(show) {
    document.getElementById('trends-section').style.display = show ? 'block' : 'none';
  }

  function setWeeksCount(n) {
    document.getElementById('weeks-count').textContent =
      n + ' semana' + (n !== 1 ? 's' : '') + ' cargada' + (n !== 1 ? 's' : '');
  }

  return { renderWeeksList, renderSummaryCards, renderDiscCards, renderAlerts, setWeekDetailTitle, showMain, showTrends, setWeeksCount };
})();
