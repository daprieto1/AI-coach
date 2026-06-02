# Triathlon Dashboard — Diego

Panel de control de temporada para seguimiento de entrenamiento de triatlón.
Lee archivos JSON exportados de Strava semana a semana y muestra tendencias de CTL/ATL/TSB, volumen por disciplina, pace de carrera y alertas automáticas.

---

## Inicio rápido

```bash
# 1. Instalar serve (solo la primera vez)
npm install -g serve

# 2. Coloca tus JSONs de Strava en data/
cp strava_2026-05-25_2026-05-31.json data/

# 3. Generar el índice de archivos
node scripts/build-index.js

# 4. Levantar el servidor local
npm run dev
# → abre http://localhost:3000
```

O con un solo comando (genera índice + levanta servidor):
```bash
npm start
```

---

## Estructura del proyecto

```
triathlon-dashboard/
├── index.html              # App principal
├── css/
│   └── style.css           # Estilos (light + dark mode)
├── js/
│   ├── analytics.js        # Cálculos: TSS, ATL, CTL, TSB, bricks, pace
│   ├── charts.js           # Gráficas con Chart.js
│   ├── ui.js               # Renderizado del DOM
│   └── app.js              # Orquestador principal
├── scripts/
│   └── build-index.js      # Genera data/index.json
├── data/
│   ├── index.json          # Generado automáticamente (no editar a mano)
│   └── strava_YYYY-MM-DD_YYYY-MM-DD.json   ← tus archivos aquí
└── package.json
```

---

## Flujo de uso semanal

1. Exporta el JSON de Strava de la semana (del proyecto en Claude)
2. Cópialo en `data/` con el nombre `strava_YYYY-MM-DD_YYYY-MM-DD.json`
3. Ejecuta `node scripts/build-index.js` para actualizar el índice
4. Recarga el navegador (o haz clic en "Recargar datos")

---

## Formato del JSON de Strava

El JSON debe tener esta estructura mínima:

```json
{
  "meta": {
    "from": "2026-05-25",
    "to": "2026-05-31",
    "total_activities": 12
  },
  "weekly_summary": {
    "total_distance_km": 259.91,
    "total_moving_time_min": 760.6,
    "total_elevation_m": 2417,
    "total_suffer_score": 828,
    "by_sport": {
      "Swim": { "count": 3, "distance_km": 6.68, "moving_time_min": 131.1, "suffer_score": 233 },
      "Ride": { "count": 5, "distance_km": 220.99, "moving_time_min": 476.1, "elevation_m": 2335, "suffer_score": 433 },
      "Run":  { "count": 4, "distance_km": 32.24, "moving_time_min": 153.4, "suffer_score": 162 }
    }
  },
  "activities": [ ... ]
}
```

---

## Métricas calculadas

| Métrica | Descripción |
|---|---|
| TSS estimado | Calculado por duración × intensity factor (HR o potencia si disponible) |
| ATL | Fatiga aguda — promedio ponderado 7 días |
| CTL | Forma crónica — promedio ponderado 42 días |
| TSB | Balance = CTL − ATL (positivo = fresco, negativo = fatigado) |
| Bricks | Sesiones Ride→Run con menos de 90 min de diferencia |
| Pace /100m | Calculado desde tiempo y distancia de natación |

---

## Continuar con Claude Code

Este proyecto es vanilla JS/HTML sin bundler. Para extenderlo con Claude Code:

```bash
# Clonar / abrir en tu editor
cd triathlon-dashboard
claude  # si tienes Claude Code instalado
```

Ideas de extensión:
- Agregar análisis de laboratorios médicos
- Exportar reporte semanal en PDF
- Integración directa con la API de Strava (OAuth)
- Notificaciones de alertas por email

---

## Objetivos de temporada (referencia)

- **Carrera objetivo:** Ironman 70.3 Barranquilla
- **Pace objetivo run:** 4:10–4:15 /km
- **Volumen nado objetivo:** ≥10 km/semana en Build
- **Limitador técnico:** natación
- **Limitador competitivo:** run off the bike
