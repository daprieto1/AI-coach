/* analytics.js — cálculos de entrenamiento */

const Analytics = (() => {

  function estimateTSS(activities) {
    let total = 0;
    activities.forEach(a => {
      const t = a.moving_time_min / 60;
      let if_ = a.intensity_factor || null;
      if (!if_ && a.avg_heartrate) {
        const hrReserve = (a.avg_heartrate - 50) / (190 - 50);
        if_ = Math.min(hrReserve * 1.05, 1.1);
      }
      if (!if_) if_ = 0.65;
      total += (t * 3600 * if_ * if_) / 3600 * 100;
    });
    return Math.round(total);
  }

  function detectBricks(activities) {
    let bricks = 0;
    const sorted = [...activities].sort((a, b) => new Date(a.date) - new Date(b.date));
    for (let i = 1; i < sorted.length; i++) {
      const prev = sorted[i - 1], curr = sorted[i];
      if (prev.sport_type === 'Ride' && curr.sport_type === 'Run') {
        const gapMin = (new Date(curr.date) - new Date(prev.date)) / 60000;
        if (gapMin < 90) bricks++;
      }
    }
    return bricks;
  }

  function fmtPace(minPerKm) {
    if (!minPerKm || minPerKm <= 0) return '—';
    const m = Math.floor(minPerKm);
    const s = Math.round((minPerKm - m) * 60);
    return m + ':' + String(s).padStart(2, '0') + ' /km';
  }

  function fmtDate(from, to) {
    const opts = { day: 'numeric', month: 'short', timeZone: 'UTC' };
    const f = new Date(from + 'T12:00:00Z').toLocaleDateString('es', opts);
    const t = new Date(to + 'T12:00:00Z').toLocaleDateString('es', { ...opts, year: 'numeric' });
    return f + ' – ' + t;
  }

  function fmtShortDate(from) {
    const d = new Date(from + 'T12:00:00Z');
    return d.toLocaleDateString('es', { day: 'numeric', month: 'short', timeZone: 'UTC' });
  }

  function processJSON(data) {
    const meta = data.meta;
    const summary = data.weekly_summary;
    const activities = data.activities || [];

    const swim = summary.by_sport.Swim || { count: 0, distance_km: 0, moving_time_min: 0, elevation_m: 0, suffer_score: 0 };
    const bike = summary.by_sport.Ride || { count: 0, distance_km: 0, moving_time_min: 0, elevation_m: 0, suffer_score: 0 };
    const run  = summary.by_sport.Run  || { count: 0, distance_km: 0, moving_time_min: 0, elevation_m: 0, suffer_score: 0 };

    const avgRunPace = run.distance_km > 0 ? run.moving_time_min / run.distance_km : null;
    const swimPace100 = swim.distance_km > 0 ? swim.moving_time_min / (swim.distance_km * 10) : null;

    return {
      key: meta.from,
      from: meta.from,
      to: meta.to,
      activities: meta.total_activities,
      distance: summary.total_distance_km,
      time_min: summary.total_moving_time_min,
      elevation: summary.total_elevation_m,
      suffer: summary.total_suffer_score,
      tss_est: estimateTSS(activities),
      swim: {
        count: swim.count,
        km: swim.distance_km,
        min: swim.moving_time_min,
        suffer: swim.suffer_score,
        pace_100m: swimPace100,
      },
      bike: {
        count: bike.count,
        km: bike.distance_km,
        min: bike.moving_time_min,
        elev: bike.elevation_m,
        suffer: bike.suffer_score,
      },
      run: {
        count: run.count,
        km: run.distance_km,
        min: run.moving_time_min,
        suffer: run.suffer_score,
        avg_pace: avgRunPace,
      },
      bricks: detectBricks(activities),
    };
  }

  function computeATLCTL(weeks) {
    let ctl = 0, atl = 0;
    return weeks.map(w => {
      const tss = w.tss_est;
      atl = atl + (tss - atl) * (1 - Math.exp(-1 / 7));
      ctl = ctl + (tss - ctl) * (1 - Math.exp(-1 / 42));
      return {
        key: w.key,
        atl: Math.round(atl),
        ctl: Math.round(ctl),
        tsb: Math.round(ctl - atl),
      };
    });
  }

  function generateAlerts(week, atlCtlEntry) {
    const alerts = [];
    const tsb = atlCtlEntry ? atlCtlEntry.tsb : null;

    if (tsb !== null && tsb < -15) {
      alerts.push({ type: 'danger', text: `TSB estimado ${tsb > 0 ? '+' : ''}${tsb}: fatiga acumulada significativa. Considera reducir intensidad los próximos 2–3 días antes de volver a cargar.` });
    }
    if (week.bricks === 0) {
      alerts.push({ type: 'danger', text: 'Sin sesiones de brick esta semana. El run off the bike es el limitador competitivo — incluir al menos 1 transición bici→run por semana en fase Build.' });
    }
    if (week.swim.km < 10) {
      alerts.push({ type: 'warn', text: `Natación: ${week.swim.km.toFixed(1)} km esta semana. Objetivo mínimo en Build: 10 km/semana para atacar el limitador técnico del nado.` });
    }
    if (week.run.avg_pace && week.run.avg_pace > 4.5) {
      alerts.push({ type: 'warn', text: `Pace de carrera ${fmtPace(week.run.avg_pace)} promedio. Para sostener 4:10–4:15 /km en Barranquilla, incluir sesiones de umbral y tempo cerca del ritmo objetivo.` });
    }
    if (week.swim.km >= 10 && week.bricks > 0 && tsb !== null && tsb > -10) {
      alerts.push({ type: 'success', text: 'Semana bien balanceada: volumen de nado adecuado, brick presente y fatiga controlada.' });
    }
    if (week.bike.elev > 1500) {
      alerts.push({ type: 'info', text: `Desnivel en bici: ${Math.round(week.bike.elev)} m — preparación específica para el perfil montañoso de Barranquilla.` });
    }
    return alerts;
  }

  return { processJSON, computeATLCTL, generateAlerts, fmtPace, fmtDate, fmtShortDate };
})();
