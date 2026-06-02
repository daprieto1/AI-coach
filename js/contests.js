/* contests.js — carga, renderizado y plantilla de competencias */

const Contests = (() => {
  let contests = [];
  let selectedId = null;

  // ─── Helpers ────────────────────────────────────────────────────────

  const DISC_META = {
    swim: { icon: '🏊', label: 'Natacion', color: '--info' },
    bike: { icon: '🚴', label: 'Ciclismo', color: '--green' },
    run:  { icon: '🏃', label: 'Carrera',  color: '--warn' },
    t1:   { icon: '🔄', label: 'T1',       color: '--text-tertiary' },
    t2:   { icon: '🔄', label: 'T2',       color: '--text-tertiary' },
    run1: { icon: '🏃', label: 'Carrera 1', color: '--warn' },
    run2: { icon: '🏃', label: 'Carrera 2', color: '--warn' },
  };

  const TYPE_LABELS = {
    triathlon: 'Triatlon',
    duathlon: 'Duatlon',
    running: 'Carrera',
    bike: 'Ciclismo',
    swim: 'Natacion',
  };

  function routeKeysFor(type) {
    if (type === 'triathlon') return ['swim', 'bike', 'run'];
    if (type === 'duathlon') return ['run1', 'bike', 'run2'];
    return [type]; // running→run? no, it's bike/swim/running
  }

  function fmtDist(m) {
    const km = m / 1000;
    return km >= 10 ? km.toFixed(1) + ' km' : km.toFixed(2) + ' km';
  }

  function fmtTime(sec) {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    return h > 0 ? `${h}h ${m}min` : `${m}min`;
  }

  function fmtTimeMin(min) {
    const h = Math.floor(min / 60);
    const m = Math.round(min % 60);
    return h > 0 ? `${h}h ${m.toString().padStart(2, '0')}min` : `${m}min`;
  }

  function daysUntil(dateStr) {
    const [y, m, d] = dateStr.split('-').map(Number);
    const target = new Date(y, m - 1, d);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.round((target - today) / 86400000);
  }

  function isDark() {
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  }

  function showToast(msg) {
    let t = document.getElementById('toast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'toast';
      t.className = 'toast';
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.classList.add('show');
    setTimeout(() => t.classList.remove('show'), 2000);
  }

  // ─── Loading ────────────────────────────────────────────────────────

  async function loadContests(contestFiles) {
    contests = [];
    await Promise.all(contestFiles.map(async fname => {
      try {
        const res = await fetch('data/contests/' + fname);
        if (res.ok) contests.push(await res.json());
      } catch (_) {}
    }));
    contests.sort((a, b) => a.date.localeCompare(b.date));
  }

  // ─── List rendering ─────────────────────────────────────────────────

  function renderContestList() {
    const el = document.getElementById('contests-list');
    const detail = document.getElementById('contest-detail');
    if (!el) return;

    detail.style.display = 'none';
    el.style.display = '';

    if (contests.length === 0) {
      el.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">🏁</div>
          <h2>Sin competencias</h2>
          <p>Coloca archivos JSON en <code>data/contests/</code> y ejecuta <code>node scripts/build-index.js</code>.</p>
        </div>`;
      return;
    }

    el.innerHTML = contests.map(c => {
      const days = daysUntil(c.date);
      const hasPlan = c.plan !== null && c.plan !== undefined;
      const statusClass = hasPlan ? 'badge-plan-ready' : 'badge-no-plan';
      const statusText = hasPlan ? 'Plan listo' : 'Sin plan';
      const daysText = days > 0 ? `${days}d` : days === 0 ? 'Hoy' : 'Pasada';
      const typeLabel = TYPE_LABELS[c.type] || c.type;
      const subLabel = c.subtype ? ` ${c.subtype.toUpperCase()}` : '';

      return `
        <div class="contest-card${selectedId === c.id ? ' active' : ''}" onclick="Contests.selectContest('${c.id}')">
          <div class="contest-card-info">
            <div class="contest-card-name">${c.name}</div>
            <div class="contest-card-meta">${c.date} · ${c.location || ''}</div>
          </div>
          <div class="contest-card-badges">
            <span class="badge badge-type">${typeLabel}${subLabel}</span>
            <span class="badge ${statusClass}">${statusText}</span>
            <span class="badge badge-days">${daysText}</span>
          </div>
        </div>`;
    }).join('');
  }

  // ─── Detail rendering ───────────────────────────────────────────────

  function selectContest(id) {
    selectedId = id;
    const c = contests.find(x => x.id === id);
    if (!c) return;

    document.getElementById('contests-list').style.display = 'none';
    const detail = document.getElementById('contest-detail');
    detail.style.display = '';

    const days = daysUntil(c.date);
    const daysText = days > 0 ? `${days} dias` : days === 0 ? 'Hoy' : 'Finalizada';
    const typeLabel = TYPE_LABELS[c.type] || c.type;
    const subLabel = c.subtype ? ` ${c.subtype.toUpperCase()}` : '';

    let html = `
      <button class="back-btn" onclick="Contests.backToList()">← Competencias</button>
      <div class="contest-detail-header">
        <div>
          <div class="contest-detail-title">${c.name}</div>
          <div class="contest-detail-meta">
            ${c.date} · ${c.location || ''}
            <span class="badge badge-type" style="margin-left:8px">${typeLabel}${subLabel}</span>
          </div>
          ${c.notes ? `<div class="contest-detail-notes">${c.notes}</div>` : ''}
        </div>
        <div class="countdown-badge">
          ${days > 0 ? days : '—'}
          <span>${days > 0 ? 'dias restantes' : daysText}</span>
        </div>
      </div>`;

    // Routes section
    html += renderRoutes(c);

    // Plan section
    if (c.plan) {
      html += renderPlan(c);
    } else {
      html += renderPlanCTA(c);
    }

    detail.innerHTML = html;
  }

  // ─── Routes rendering ──────────────────────────────────────────────

  function renderRoutes(c) {
    if (!c.routes) return '';
    const keys = Object.keys(c.routes);
    if (keys.length === 0) return '';

    let html = '<p class="section-label" style="margin-top:20px">Rutas del circuito</p><div class="routes-grid">';

    for (const key of keys) {
      const route = c.routes[key];
      if (!route) continue;
      const meta = DISC_META[key] || { icon: '📍', label: key, color: '--text' };
      const mapUrl = isDark() ? (route.map_urls?.dark_url || route.map_urls?.url) : route.map_urls?.url;

      html += `
        <div class="route-card">
          <div class="disc-header">
            <div class="disc-icon" style="background: var(${meta.color}-bg); color: var(${meta.color}-text)">${meta.icon}</div>
            <div>
              <div class="disc-name">${meta.label}</div>
              <div class="disc-count">${route.name || ''}</div>
            </div>
          </div>
          ${mapUrl ? `<img class="route-map-img" src="${mapUrl}" alt="Mapa ${meta.label}" loading="lazy">` : ''}
          <div class="route-stats">
            <div class="disc-stat">
              <span class="disc-stat-label">Distancia</span>
              <span class="disc-stat-value">${fmtDist(route.distance)}</span>
            </div>
            <div class="disc-stat">
              <span class="disc-stat-label">Elevacion</span>
              <span class="disc-stat-value">${route.elevation_gain.toFixed(0)} m</span>
            </div>
            <div class="disc-stat">
              <span class="disc-stat-label">Tiempo est.</span>
              <span class="disc-stat-value">${fmtTime(route.estimated_moving_time)}</span>
            </div>
          </div>
          ${renderSegmentsTable(route.segments, key)}
        </div>`;
    }

    html += '</div>';
    return html;
  }

  function renderSegmentsTable(segments, discipline) {
    if (!segments || segments.length === 0) return '';

    const rows = segments.map(s => {
      const steep = (discipline === 'bike' && Math.abs(s.average_grade) >= 3);
      return `
        <tr class="${steep ? 'steep-segment' : ''}">
          <td>${s.name}</td>
          <td>${(s.distance / 1000).toFixed(1)} km</td>
          <td>${s.average_grade.toFixed(1)}%</td>
          <td>${s.maximum_grade.toFixed(1)}%</td>
          <td>${s.elevation_low.toFixed(0)}–${s.elevation_high.toFixed(0)} m</td>
        </tr>`;
    }).join('');

    return `
      <details class="segments-details">
        <summary>${segments.length} segmento${segments.length > 1 ? 's' : ''}</summary>
        <table class="segments-table">
          <thead><tr>
            <th>Segmento</th><th>Dist</th><th>Grad. prom</th><th>Grad. max</th><th>Elevacion</th>
          </tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </details>`;
  }

  // ─── Plan CTA ───────────────────────────────────────────────────────

  function renderPlanCTA(c) {
    return `
      <hr class="divider">
      <div class="plan-cta">
        <h3>Sin plan de carrera</h3>
        <p>Copia la plantilla, pegala en tu Proyecto de Claude con los datos del segmento de Strava, y agrega el plan generado al archivo JSON.</p>
        <button onclick="Contests.copyPromptTemplate('${c.id}')">Copiar plantilla para Claude</button>
      </div>`;
  }

  // ─── Plan rendering ─────────────────────────────────────────────────

  function renderPlan(c) {
    const plan = c.plan;
    let html = '<hr class="divider">';

    // Strategy note
    if (plan.race_strategy?.notes) {
      html += `
        <div class="alert-box alert-info" style="margin-bottom:16px">
          <span class="alert-icon">💡</span>
          <div><strong>Estrategia:</strong> ${plan.race_strategy.notes}</div>
        </div>`;
    }

    // Race timeline
    html += renderRaceTimeline(plan);

    // Leg cards
    html += '<p class="section-label">Plan por disciplina</p><div class="disc-grid plan-legs-grid">';
    for (const leg of plan.legs) {
      if (leg.discipline === 't1' || leg.discipline === 't2') {
        html += renderTransitionCard(leg);
      } else {
        html += renderLegCard(leg);
      }
    }
    html += '</div>';

    // Nutrition
    if (plan.nutrition) {
      html += renderNutritionTable(plan.nutrition);
    }

    // Gear checklist
    if (plan.gear_checklist) {
      html += renderGearChecklist(c.id, plan.gear_checklist);
    }

    return html;
  }

  function renderRaceTimeline(plan) {
    const legs = plan.legs.filter(l => l.target_time_min);
    const total = legs.reduce((s, l) => s + l.target_time_min, 0);
    if (total === 0) return '';

    const segments = legs.map(l => {
      const pct = Math.max((l.target_time_min / total) * 100, 5);
      const meta = DISC_META[l.discipline] || { icon: '?', label: l.discipline };
      const isTransition = l.discipline === 't1' || l.discipline === 't2';
      return `
        <div class="timeline-segment timeline-segment-${l.discipline}" style="flex: ${pct}">
          <span class="seg-time">${fmtTimeMin(l.target_time_min)}</span>
          <span class="seg-label">${meta.label}</span>
        </div>`;
    }).join('');

    return `
      <p class="section-label">Linea de tiempo — ${fmtTimeMin(total)} total</p>
      <div class="race-timeline">${segments}</div>`;
  }

  function renderLegCard(leg) {
    const meta = DISC_META[leg.discipline] || { icon: '?', label: leg.discipline, color: '--text' };
    const strategyLabels = { even: 'Ritmo constante', negative_split: 'Negative split', positive_split: 'Positive split', conservative_start: 'Salida conservadora' };

    let stats = '';
    stats += `<div class="disc-stat"><span class="disc-stat-label">Tiempo objetivo</span><span class="disc-stat-value">${fmtTimeMin(leg.target_time_min)}</span></div>`;
    if (leg.pace) stats += `<div class="disc-stat"><span class="disc-stat-label">Pace</span><span class="disc-stat-value">${leg.pace.value} ${leg.pace.unit}</span></div>`;
    if (leg.power) stats += `<div class="disc-stat"><span class="disc-stat-label">Potencia</span><span class="disc-stat-value">${leg.power.target_watts}W (${leg.power.range})</span></div>`;
    if (leg.hr_zone) stats += `<div class="disc-stat"><span class="disc-stat-label">FC max</span><span class="disc-stat-value">Z${leg.hr_zone.target} — ${leg.hr_zone.max_bpm} bpm</span></div>`;
    if (leg.strategy) stats += `<div class="disc-stat"><span class="disc-stat-label">Estrategia</span><span class="disc-stat-value">${strategyLabels[leg.strategy] || leg.strategy}</span></div>`;

    let segHtml = '';
    if (leg.segments && leg.segments.length > 0) {
      const rows = leg.segments.map(s =>
        `<tr><td>${s.name}</td><td>${s.distance_label}</td><td>${s.notes}</td></tr>`
      ).join('');
      segHtml = `
        <table class="plan-segments-table">
          <thead><tr><th>Tramo</th><th>Dist</th><th>Notas</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>`;
    }

    return `
      <div class="disc-card">
        <div class="disc-header">
          <div class="disc-icon" style="background: var(${meta.color}-bg); color: var(${meta.color}-text)">${meta.icon}</div>
          <div class="disc-name">${meta.label}</div>
        </div>
        ${stats}
        ${segHtml}
      </div>`;
  }

  function renderTransitionCard(leg) {
    const meta = DISC_META[leg.discipline];
    const items = (leg.checklist || []).map(i => `<li>${i}</li>`).join('');
    return `
      <div class="disc-card transition-card">
        <div class="disc-header">
          <div class="disc-icon" style="background: var(--bg-tertiary); color: var(--text-secondary)">${meta.icon}</div>
          <div class="disc-name">${meta.label}</div>
        </div>
        <div class="disc-stat">
          <span class="disc-stat-label">Tiempo objetivo</span>
          <span class="disc-stat-value">${fmtTimeMin(leg.target_time_min)}</span>
        </div>
        ${items ? `<ul class="transition-checklist">${items}</ul>` : ''}
      </div>`;
  }

  // ─── Nutrition table ────────────────────────────────────────────────

  function renderNutritionTable(nutr) {
    let html = '<p class="section-label" style="margin-top:20px">Plan de nutricion</p>';
    html += '<table class="nutrition-table"><thead><tr><th>Momento</th><th>Item</th><th>Cal</th><th>Carbs (g)</th><th>Fluido (ml)</th></tr></thead><tbody>';

    if (nutr.pre_race && nutr.pre_race.length > 0) {
      html += '<tr class="nutrition-section-label"><td colspan="5">Pre-carrera</td></tr>';
      for (const r of nutr.pre_race) {
        html += `<tr><td>${r.timing}</td><td>${r.item}</td><td>${r.calories}</td><td>${r.carbs_g}</td><td>${r.fluid_ml}</td></tr>`;
      }
    }

    if (nutr.during_race && nutr.during_race.length > 0) {
      html += '<tr class="nutrition-section-label"><td colspan="5">Durante carrera</td></tr>';
      for (const r of nutr.during_race) {
        html += `<tr><td>${r.timing}</td><td>${r.item}</td><td>${r.calories}</td><td>${r.carbs_g}</td><td>${r.fluid_ml}</td></tr>`;
      }
    }

    if (nutr.totals) {
      const t = nutr.totals;
      html += `<tr class="totals-row"><td>TOTAL</td><td>${t.carbs_per_hour_g ? t.carbs_per_hour_g + ' g/h carbs' : ''}</td><td>${t.calories}</td><td>${t.carbs_g}</td><td>${t.fluid_ml}</td></tr>`;
    }

    html += '</tbody></table>';
    return html;
  }

  // ─── Gear checklist ─────────────────────────────────────────────────

  function renderGearChecklist(contestId, checklist) {
    const storageKey = 'gear-' + contestId;
    let checked = {};
    try { checked = JSON.parse(localStorage.getItem(storageKey) || '{}'); } catch (_) {}

    let html = '<p class="section-label" style="margin-top:20px">Checklist de equipo</p><div class="gear-grid">';

    for (const cat of checklist) {
      const items = cat.items.map((item, i) => {
        const key = cat.category + '-' + i;
        const isChecked = checked[key] || false;
        return `
          <label class="gear-item ${isChecked ? 'checked' : ''}">
            <input type="checkbox" ${isChecked ? 'checked' : ''} onchange="Contests._toggleGear('${contestId}','${key}',this)">
            ${item}
          </label>`;
      }).join('');

      html += `
        <div class="gear-category">
          <div class="gear-category-title">${cat.category}</div>
          ${items}
        </div>`;
    }

    html += '</div>';
    return html;
  }

  function _toggleGear(contestId, key, el) {
    const storageKey = 'gear-' + contestId;
    let checked = {};
    try { checked = JSON.parse(localStorage.getItem(storageKey) || '{}'); } catch (_) {}
    checked[key] = el.checked;
    localStorage.setItem(storageKey, JSON.stringify(checked));
    el.parentElement.classList.toggle('checked', el.checked);
  }

  // ─── Prompt template ───────────────────────────────────────────────

  function generatePromptTemplate(c) {
    let prompt = `## Competencia: ${c.name}\n`;
    prompt += `- Fecha: ${c.date}\n`;
    prompt += `- Tipo: ${TYPE_LABELS[c.type] || c.type}${c.subtype ? ' ' + c.subtype.toUpperCase() : ''}\n`;
    prompt += `- Ubicacion: ${c.location || 'N/A'}\n`;
    if (c.notes) prompt += `- Notas: ${c.notes}\n`;

    // Route summaries
    if (c.routes) {
      prompt += `\n## Datos del circuito (Strava)\n`;
      for (const [key, route] of Object.entries(c.routes)) {
        if (!route) continue;
        const meta = DISC_META[key] || { label: key };
        prompt += `\n### ${meta.label} — ${route.name || key}\n`;
        prompt += `- Distancia: ${fmtDist(route.distance)}\n`;
        prompt += `- Elevacion: ${route.elevation_gain.toFixed(0)} m\n`;
        prompt += `- Tiempo estimado: ${fmtTime(route.estimated_moving_time)}\n`;
        if (route.segments && route.segments.length > 0) {
          prompt += `- Segmentos:\n`;
          for (const s of route.segments) {
            prompt += `  - ${s.name}: ${(s.distance / 1000).toFixed(1)} km, grad prom ${s.average_grade.toFixed(1)}%, max ${s.maximum_grade.toFixed(1)}%, elev ${s.elevation_low.toFixed(0)}-${s.elevation_high.toFixed(0)} m\n`;
          }
        }
      }
    }

    prompt += `\n## Instrucciones\n`;
    prompt += `Genera un plan de carrera dia de la competencia con pace y nutricion. Responde UNICAMENTE con un JSON valido (sin markdown, sin texto adicional) siguiendo exactamente este esquema:\n\n`;
    prompt += '```json\n';
    prompt += JSON.stringify({
      generated_at: "ISO 8601 timestamp",
      race_strategy: { approach: "conservative_start | even | aggressive", notes: "Descripcion de la estrategia general" },
      legs: [
        {
          discipline: "swim | bike | run | t1 | t2",
          target_time_min: 0,
          pace: { value: 0, unit: "min/100m | km/h | min/km" },
          power: { target_watts: 0, range: "min-max" },
          strategy: "even | negative_split | positive_split",
          hr_zone: { target: 0, max_bpm: 0 },
          segments: [{ name: "", distance_label: "", notes: "" }]
        },
        {
          discipline: "t1 | t2",
          target_time_min: 0,
          checklist: ["item1", "item2"]
        }
      ],
      nutrition: {
        pre_race: [{ timing: "", item: "", calories: 0, carbs_g: 0, fluid_ml: 0 }],
        during_race: [{ timing: "", item: "", calories: 0, carbs_g: 0, fluid_ml: 0 }],
        totals: { calories: 0, carbs_g: 0, fluid_ml: 0, carbs_per_hour_g: 0 }
      },
      gear_checklist: [{ category: "", items: [""] }]
    }, null, 2);
    prompt += '\n```\n';

    return prompt;
  }

  function copyPromptTemplate(id) {
    const c = contests.find(x => x.id === id);
    if (!c) return;
    const text = generatePromptTemplate(c);
    navigator.clipboard.writeText(text).then(() => {
      showToast('Plantilla copiada al portapapeles');
    }).catch(() => {
      // Fallback: show in a textarea
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;z-index:9999;font-size:12px;padding:20px';
      document.body.appendChild(ta);
      ta.select();
      ta.addEventListener('blur', () => ta.remove());
    });
  }

  // ─── Navigation ─────────────────────────────────────────────────────

  function backToList() {
    selectedId = null;
    renderContestList();
  }

  // ─── Public API ─────────────────────────────────────────────────────

  return {
    loadContests,
    renderContestList,
    selectContest,
    copyPromptTemplate,
    backToList,
    _toggleGear,
  };
})();
