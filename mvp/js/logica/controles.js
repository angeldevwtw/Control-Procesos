/* Controles proactivos y datos del reporte para directivos: avisan antes de que algo falle y resumen el cumplimiento.
   Son reglas fijas (sin IA): siempre dan lo mismo con los mismos datos, así el envío puede salir solo. No usa la pantalla. */
"use strict";

const DIAS_AVISO = 2;          // días hábiles antes del vencimiento en que se avisa al responsable
const VENTANA_RIESGO = 3;      // últimas ejecuciones que se miran para decir que una actividad viene fallando
const FALLAS_RIESGO = 2;       // cuántas de esas tarde o sin marcar la ponen "en riesgo"

/* sin marcar y vence hoy o en los próximos días hábiles */
function vencenPronto(lista = ejecucionesVisibles()) {
  return lista.filter(e => !e.cumplimiento && (e.estado === "Vence hoy" || (e.estado === "Próxima a vencer" && habilesEntre(APP.ahora, e.vence) <= DIAS_AVISO)))
    .sort((a, b) => a.vence - b.vence);
}

/* actividades que vienen saliendo tarde o sin marcar en sus últimas ejecuciones */
function actividadesEnRiesgo(actividades = actividadesVisibles()) {
  return actividades.map(act => {
    const ultimas = [...resumenActividad(act).exigibles].sort((a, b) => b.vence - a.vence).slice(0, VENTANA_RIESGO);
    return {act, de: ultimas.length, fallas: ultimas.filter(e => e.resultado !== "A tiempo").length, ultima: ultimas[0]};
  }).filter(r => r.fallas >= FALLAS_RIESGO).sort((a, b) => b.fallas - a.fallas || b.ultima.vence - a.ultima.vence);
}

/* reporte diario: lo vencido que llegó al nivel del usuario, lo que vence pronto (solo lo propio del analista) y lo que está en riesgo */
function reporteDiario(u) {
  const {vencidas, revisar} = alertasDe(u);
  const propias = e => aCargoDe(e, u.nombre);
  return {
    vencidas, revisar,
    pronto: esAnalista(u) ? vencenPronto().filter(propias) : [],
    riesgo: u.rol === "direccion" ? [] : actividadesEnRiesgo(),
  };
}

/* lista del día de una analista, en orden de prioridad: vencidas, devueltas por la líder, lo que vence hoy y lo de los próximos días.
   Solo lo que está a su cargo (también lo que cubre por la ausencia de otra persona) y que todavía no marcó. Si está ausente, nada */
const PESO_CRITICIDAD = {Alta: 0, Media: 1, Baja: 2};
const porCriticidad = (a, b) => (PESO_CRITICIDAD[criticidadDe(a.act)] ?? 3) - (PESO_CRITICIDAD[criticidadDe(b.act)] ?? 3);

function tareasDeHoy(u) {
  if (ausenciaDe(APP.estado, u.nombre, iso(APP.ahora))) return {vencidas: [], devueltas: [], hoy: [], pronto: []};
  const mias = ejecucionesVisibles().filter(e => e.encargados.includes(u.nombre) && !e.cumplimiento && !e.porRevisar);
  const devuelta = e => e.devoluciones.length > 0;
  return {
    vencidas: mias.filter(e => e.estado === "Vencida").sort((a, b) => porCriticidad(a, b) || b.atraso - a.atraso),
    devueltas: mias.filter(e => devuelta(e) && e.estado !== "Vencida").sort((a, b) => a.vence - b.vence || porCriticidad(a, b)),
    hoy: mias.filter(e => e.estado === "Vence hoy" && !devuelta(e)).sort(porCriticidad),
    pronto: vencenPronto(mias).filter(e => e.estado !== "Vence hoy" && !devuelta(e)).sort((a, b) => a.vence - b.vence || porCriticidad(a, b)),
  };
}

/* ---------- reporte para directivos ---------- */
const PERIODOS_DIRECTIVO = {
  mensual: {nombre: "Reporte mensual", tablero: "anterior"},   // el mes que cerró
  semanal: {nombre: "Reporte semanal", tablero: "mes"},        // lo corrido del mes
  rango: {nombre: "Reporte de cumplimiento", tablero: "rango"}, // las fechas que se elijan, a pedido
};

const pctDe = lista => pctATiempo(contarResultados(lista));

/* datos del reporte para directivos; a pedido, rango = {desde, hasta} o {clave} de un periodo fijo del tablero */
function datosDirectivo(periodo, rango) {
  const {nombre, tablero} = PERIODOS_DIRECTIVO[periodo];
  // a pedido también se puede pedir un periodo fijo del tablero (rango.clave) para que las cifras sean las mismas
  const p = periodoReporte(periodo === "rango" ? rango.clave || "rango" : tablero, rango), base = p.base;
  const conteo = contarResultados(base);
  const ultimo = desfaseDe(p.hasta), seisMeses = baseReporte(ultimo - 5, ultimo);
  const tendencia = mesesDe(ultimo - 5, ultimo).map(m => ({clave: m, pct: pctDe(seisMeses.filter(e => e.mes === m))}));
  const grupos = clave => agruparPor(base, VALOR_DIMENSION[clave]).sort((a, b) => a.pct - b.pct);
  const pendientes = ejecucionesVisibles().filter(e => e.estado === "Vencida" || (e.estado === "Por revisar" && e.atraso > 0)).sort((a, b) => b.atraso - a.atraso);
  const actividades = actividadesVisibles();
  return {
    periodo, nombre, mes: p.hasta.slice(0, 7), desde: p.desde, hasta: p.hasta, corte: iso(APP.ahora), meta: APP.estado.meta,
    pct: pctATiempo(conteo), pctPrevio: p.previa ? pctDe(p.previa) : null, conteo, evaluadas: totalDe(conteo),
    aDireccion: base.filter(e => e.nivel === "Dirección").length,
    tendencia, ramos: grupos("ramo"), responsables: grupos("responsable"),
    pendientes, riesgo: actividadesEnRiesgo(),
    /* el reporte a pedido mira el periodo elegido; la carga de los meses que vienen va en los automáticos */
    carga: periodo === "rango" ? [] : cargaMensual(), pesados: periodo === "rango" ? [] : mesesPesados(),
    porCompletar: {fechas: actividades.filter(a => a.fechaPorConfirmar).length, filial: actividades.filter(a => !filialDe(a)).length, total: actividades.length},
  };
}

/* la lectura del reporte, armada con plantillas a partir de las cifras: siempre correcta, sin revisión */
function lecturaDirectivo(d) {
  if (!d.evaluadas) return ["Todavía no hay ejecuciones con fecha de vencimiento en este periodo."];
  const pp = v => `${Math.abs(Math.round(v * 1000) / 10).toLocaleString("es-CO")} puntos`;
  const frases = [];
  const frente = d.pct >= d.meta ? `cumple la meta de ${fmtPct(d.meta, 0)}` : `queda ${pp(d.meta - d.pct)} por debajo de la meta de ${fmtPct(d.meta, 0)}`;
  const anterior = d.periodo === "rango" ? "el periodo anterior de igual duración" : "el mes anterior";
  const cambio = d.pctPrevio == null ? "" : Math.abs(d.pct - d.pctPrevio) < .0005 ? `, igual que ${anterior}`
    : `, ${pp(d.pct - d.pctPrevio)} ${d.pct > d.pctPrevio ? "más" : "menos"} que ${anterior}`;
  const cuando = {mensual: `En ${fmtMesLargo(d.mes)}`, semanal: "En lo corrido del mes", rango: oracion(fmtRango(d.desde, d.hasta))}[d.periodo];
  frases.push(`${cuando} se cumplió a tiempo el ${fmtPct(d.pct)} de ${plural(d.evaluadas, "ejecución", "ejecuciones")}: ${frente}${cambio}.`);
  const bajos = d.ramos.filter(g => g.pct < d.meta);
  if (bajos.length) frases.push(`${bajos.length === 1 ? "El ramo por debajo de la meta es" : "Los ramos por debajo de la meta son"} ${bajos.slice(0, 3).map(g => `${g.clave} (${fmtPct(g.pct, 0)})`).join(", ")}.`);
  else frases.push("Todos los ramos cumplen la meta.");
  if (d.aDireccion) frases.push(`${plural(d.aDireccion, "ejecución llegó", "ejecuciones llegaron")} a la dirección por atraso.`);
  if (d.pendientes.length) {
    const p = d.pendientes[0];
    frases.push(`Hoy ${d.pendientes.length === 1 ? "queda 1 actividad vencida" : `quedan ${d.pendientes.length} actividades vencidas`} sin cumplir; la más antigua es ${p.act.ramo} · ${p.act.proceso} (${p.act.responsables.join(", ")}), con ${fmtDias(p.atraso)} de atraso.`);
  } else frases.push("Hoy no hay actividades vencidas sin cumplir.");
  if (d.pesados.length) frases.push(`Viene${d.pesados.length > 1 ? "n" : ""} con más carga de lo normal: ${d.pesados.map(m => fmtMesLargo(m.mes)).join(", ")}.`);
  if (d.riesgo.length) frases.push(`${plural(d.riesgo.length, "actividad viene", "actividades vienen")} saliendo tarde o sin marcar en sus últimas ejecuciones.`);
  return frases;
}

/* ---------- carga de los próximos meses ---------- */
const MESES_CARGA = 3;            // meses hacia adelante que se proyectan
const MESES_REFERENCIA = 3;       // meses cerrados que definen la carga "normal"
const UMBRAL_PESADO = 1.15;       // un mes es pesado si trae 15 % más vencimientos por día hábil que lo normal
const UMBRAL_PERSONA = 1.25;      // y una persona, si trae 25 % más vencimientos que su promedio

function habilesDelMes(clave) {
  const [a, m] = clave.split("-").map(Number);
  let n = 0;
  for (let d = new Date(a, m - 1, 1); d.getMonth() === m - 1; d.setDate(d.getDate() + 1)) if (esHabil(d)) n++;
  return n;
}

/* días hábiles en que la persona está ausente dentro del mes */
function ausenciaEnMes(persona, clave) {
  const [a, m] = clave.split("-").map(Number);
  let n = 0;
  for (let d = new Date(a, m - 1, 1); d.getMonth() === m - 1; d.setDate(d.getDate() + 1)) if (esHabil(d) && ausenciaDe(APP.estado, persona, iso(d))) n++;
  return n;
}

/* vencimientos por mes (los cerrados de referencia y los que vienen), con su densidad, criticidad y carga por persona */
function cargaMensual() {
  APP.cache.carga ??= (() => {
    const visibles = new Set(actividadesVisibles().map(a => a.id));
    const lista = ejecuciones(APP.estado, inicioMes(APP.ahora, -MESES_REFERENCIA), inicioMes(APP.ahora, MESES_CARGA), APP.ahora).filter(e => visibles.has(e.act.id));
    return mesesDe(-MESES_REFERENCIA, MESES_CARGA).map((mes, i) => {
      const del = lista.filter(e => e.mes === mes), habiles = habilesDelMes(mes);
      const porPersona = {};
      for (const e of del) for (const n of e.act.responsables) porPersona[n] = (porPersona[n] || 0) + 1;
      return {mes, referencia: i < MESES_REFERENCIA, actual: i === MESES_REFERENCIA, total: del.length, habiles, porDia: del.length / habiles,
        criticas: del.filter(e => criticidadDe(e.act) === "Alta").length, anuales: del.filter(e => reglaDe(APP.estado, e.act).tipo === "anual").length, porPersona};
    });
  })();
  return APP.cache.carga;
}

/* meses que vienen más pesados que lo normal y por qué */
/* "lo normal": los meses cerrados con vencimientos. Si la herramienta es nueva y ninguno tiene, el promedio de los meses con datos
   (si no, lo normal sería 0 y la comparación no diría nada) */
function referenciaCarga(carga = cargaMensual()) {
  const cerrados = carga.filter(m => m.referencia && m.total);
  const ref = cerrados.length ? cerrados : carga.filter(m => m.total);
  return {ref, conCerrados: cerrados.length > 0, normal: ref.reduce((s, m) => s + m.porDia, 0) / (ref.length || 1)};
}

function mesesPesados() {
  const carga = cargaMensual(), {ref} = referenciaCarga(carga);
  const prom = f => ref.reduce((s, m) => s + f(m), 0) / (ref.length || 1);
  const porDiaNormal = prom(m => m.porDia), criticasNormal = prom(m => m.criticas);
  const personas = [...new Set(carga.flatMap(m => Object.keys(m.porPersona)))];
  const normalPersona = Object.fromEntries(personas.map(p => [p, prom(m => m.porPersona[p] || 0)]));
  return carga.filter(m => !m.referencia).map(m => {
    const razones = [];
    const exceso = porDiaNormal ? m.porDia / porDiaNormal : 1;
    if (exceso >= UMBRAL_PESADO) razones.push(`${plural(m.total, "vencimiento", "vencimientos")} en ${m.habiles} días hábiles: ${fmtPct(exceso - 1, 0)} más por día que lo normal`);
    if (m.criticas > criticasNormal) razones.push(`${plural(m.criticas, "vencimiento", "vencimientos")} de criticidad alta (lo normal: ${fmtNum(criticasNormal)})`);
    if (m.anuales) razones.push(`${plural(m.anuales, "actividad anual", "actividades anuales")} en el mes`);
    for (const p of personas) {
      const n = m.porPersona[p] || 0, ausente = ausenciaEnMes(p, m.mes);
      if (normalPersona[p] && n >= normalPersona[p] * UMBRAL_PERSONA) razones.push(`${p}: ${plural(n, "vencimiento", "vencimientos")}, ${fmtPct(n / normalPersona[p] - 1, 0)} más que su promedio`);
      if (ausente && n) razones.push(`${p} estará ausente ${plural(ausente, "día hábil", "días hábiles")} con ${plural(n, "vencimiento", "vencimientos")} en el mes`);
    }
    return {...m, exceso, razones};
  }).filter(m => m.razones.length);
}
