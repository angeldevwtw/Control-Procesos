/* Indicadores de cumplimiento: conteo por resultado y porcentaje a tiempo. */
"use strict";

const totalDe = g => RESULTADOS.reduce((s, r) => s + (g[r] || 0), 0);

const pctATiempo = g => { const t = RESULTADOS.reduce((s, r) => s + (g[r] || 0), 0); return t ? (g["A tiempo"] || 0) / t : null; };

/* conteo por resultado de un grupo de ejecuciones exigibles */
function contarResultados(lista) {
  const g = {"A tiempo": 0, "Tarde": 0, "Sin cumplir": 0};
  for (const e of lista) if (e.exigible) g[e.resultado]++;
  return g;
}
