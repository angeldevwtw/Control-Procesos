/* Datos del tablero de reportes: periodos, dimensiones, filtro cruzado y agrupaciones. */
"use strict";

/* periodo: [nombre, mes desde, mes hasta] relativos al mes actual; "rango" = las fechas que se elijan */
const PERIODOS = {mes: ["Mes actual", 0, 0], anterior: ["Mes anterior", -1, -1], "3m": ["Últimos 3 meses", -2, 0], "6m": ["Últimos 6 meses", -5, 0], rango: ["Elegir fechas"]};

/* valor de cada ejecución en cada dimensión del tablero */
const VALOR_DIMENSION = {
  coordinacion: e => e.act.coordinacion,
  filial: e => nombreFilial(e.act),
  ramo: e => e.act.ramo,
  proceso: e => e.act.proceso,
  responsable: e => e.act.responsables.includes(e.cumplimiento?.por) ? e.cumplimiento.por : e.act.responsables[0],
  periodicidad: e => reglaDe(APP.estado, e.act).tipo,
  resultado: e => e.resultado,
  mes: e => e.mes,
};

/* nombre y texto visible de cada dimensión del tablero */
const DIMENSIONES = {
  coordinacion: {nombre: "Coordinación"},
  filial: {nombre: "Filial"},
  ramo: {nombre: "Ramo"},
  proceso: {nombre: "Proceso"},
  responsable: {nombre: "Responsable"},
  periodicidad: {nombre: "Periodicidad", texto: v => PERIODICIDADES[v]},
  resultado: {nombre: "Resultado"},
  mes: {nombre: "Mes", texto: m => fmtMesLargo(m)},
};

const mesesDe = (desde, hasta) => Array.from({length: hasta - desde + 1}, (_, i) => iso(inicioMes(APP.ahora, desde + i)).slice(0, 7));

function baseReporte(desde, hasta) {
  const meses = new Set(mesesDe(desde, hasta));
  return ejecucionesVisibles().filter(e => e.exigible && meses.has(e.mes));
}

/* ejecuciones exigibles que vencen entre dos fechas aaaa-mm-dd, ambas incluidas */
const baseRango = (desde, hasta) => ejecucionesVisibles().filter(e => e.exigible && iso(e.vence) >= desde && iso(e.vence) <= hasta);

const masDiasIso = (dia, n) => { const d = new Date(`${dia}T00:00`); d.setDate(d.getDate() + n); return iso(d); };
const primerDiaHistoria = () => iso(inicioMes(APP.ahora, 1 - MESES_HISTORIA));
/* cuántos meses hay del mes actual al de esa fecha (negativo hacia atrás) */
const desfaseDe = dia => (+dia.slice(0, 4) - APP.ahora.getFullYear()) * 12 + (+dia.slice(5, 7) - 1 - APP.ahora.getMonth());

/* el rango que se puede elegir: desde el inicio de la historia hasta hoy; por defecto, lo corrido del mes */
const limitesRango = () => ({min: primerDiaHistoria(), max: iso(APP.ahora)});
const rangoInicial = () => ({desde: iso(inicioMes(APP.ahora, 0)), hasta: iso(APP.ahora)});

/* el periodo del tablero y del reporte a pedido: los fijos van por mes; el rango, por fecha de vencimiento.
   previa = el periodo anterior de igual duración, si cabe en la historia */
function periodoReporte(clave, rango) {
  if (clave === "rango") {
    const {desde, hasta} = rango, dias = Math.round((new Date(`${hasta}T00:00`) - new Date(`${desde}T00:00`)) / 864e5) + 1;
    const previoDesde = masDiasIso(desde, -dias);
    return {clave, nombre: fmtRango(desde, hasta), desde, hasta, dias, meses: mesesDe(desfaseDe(desde), desfaseDe(hasta)),
      base: baseRango(desde, hasta), previa: previoDesde >= primerDiaHistoria() ? baseRango(previoDesde, masDiasIso(desde, -1)) : null};
  }
  const [nombre, d, h] = PERIODOS[clave], duracion = h - d + 1, fin = iso(new Date(APP.ahora.getFullYear(), APP.ahora.getMonth() + h + 1, 0));
  return {clave, nombre, desde: iso(inicioMes(APP.ahora, d)), hasta: fin < iso(APP.ahora) ? fin : iso(APP.ahora), meses: mesesDe(d, h),
    base: baseReporte(d, h), previa: d - duracion >= 1 - MESES_HISTORIA ? baseReporte(d - duracion, h - duracion) : null};
}

/* aplica todos los filtros menos el de la dimensión indicada: así cada gráfico muestra sus barras y resalta la elegida */
function aplicar(lista, f, excepto) {
  return lista.filter(e => Object.entries(VALOR_DIMENSION).every(([k, valor]) => k === excepto || !f[k] || valor(e) === f[k]));
}

function agruparPor(lista, clave) {
  const m = new Map();
  for (const e of lista) {
    const k = clave(e);
    const g = m.get(k) || m.set(k, {clave: k, "A tiempo": 0, "Tarde": 0, "Sin cumplir": 0, atraso: 0, lista: []}).get(k);
    g[e.resultado]++; g.lista.push(e);
    if (e.resultado === "Tarde") g.atraso += e.atraso;
  }
  for (const g of m.values()) g.pct = pctATiempo(g);
  return [...m.values()];
}
