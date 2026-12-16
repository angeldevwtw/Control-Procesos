/* Lectura de cada gráfica: frases armadas con plantillas a partir de las mismas cifras que se dibujan.
   Como la del reporte (lecturaDirectivo), siempre es correcta y no necesita revisión: dice qué muestran los datos, no por qué.
   También arma los datos que recibe el asistente cuando se pregunta desde una gráfica. */
"use strict";

/* un grupo con menos ejecuciones no se nombra como el más bajo: un 0 % de 1 no dice mucho */
const MIN_EVALUADAS = 3;

const puntosLectura = v => `${Math.abs(Math.round(v * 1000) / 10).toLocaleString("es-CO")} puntos`;
const frenteMeta = (pct, meta) => pct >= meta ? "cumple la meta" : `${puntosLectura(meta - pct)} por debajo de la meta`;
const conDatos = grupos => grupos.filter(g => totalDe(g));
/* los grupos con suficientes ejecuciones para compararlos; si ninguno llega, todos */
const comparables = grupos => { const c = grupos.filter(g => totalDe(g) >= MIN_EVALUADAS); return c.length ? c : grupos; };
const masBajo = grupos => comparables(grupos).reduce((a, b) => pctATiempo(b) < pctATiempo(a) ? b : a);
const masAlto = grupos => comparables(grupos).reduce((a, b) => pctATiempo(b) > pctATiempo(a) ? b : a);
const detalleGrupo = g => `${fmtPct(pctATiempo(g))} a tiempo de ${plural(totalDe(g), "ejecución", "ejecuciones")}`;

/* columnas por mes: el último mes con datos frente a la meta y al anterior, y el mejor y el peor del periodo */
function lecturaMeses(grupos, meta, mesActual = iso(APP.ahora).slice(0, 7)) {
  const con = conDatos(grupos);
  if (!con.length) return [];
  const ultimo = con[con.length - 1], previo = con[con.length - 2], pct = pctATiempo(ultimo);
  const enCurso = ultimo.clave === mesActual ? " (en curso)" : "";
  let cambio = "";
  if (previo) {
    const d = pct - pctATiempo(previo);
    cambio = Math.abs(d) < .0005 ? `; igual que ${previo.nombre}` : `; ${d > 0 ? "sube" : "baja"} ${puntosLectura(d)} frente a ${previo.nombre}`;
  }
  const frases = [`${oracion(ultimo.nombre)}${enCurso}: ${detalleGrupo(ultimo)}, ${frenteMeta(pct, meta)}${cambio}.`];
  if (con.length >= 3) {
    const bajo = masBajo(con), alto = masAlto(con);
    if (pctATiempo(bajo) !== pctATiempo(alto)) frases.push(`En el periodo, el mejor mes fue ${alto.nombre} (${fmtPct(pctATiempo(alto), 0)}) y el más bajo ${bajo.nombre} (${fmtPct(pctATiempo(bajo), 0)}).`);
    const debajo = con.filter(g => pctATiempo(g) < meta).length;
    frases.push(!debajo ? "Todos los meses cumplieron la meta." : debajo === con.length ? `Los ${con.length} meses quedaron por debajo de la meta.`
      : `${debajo} de ${con.length} meses quedaron por debajo de la meta.`);
  }
  if (ultimo["Sin cumplir"]) frases.push(`${oracion(ultimo.nombre)} tiene ${plural(ultimo["Sin cumplir"], "ejecución sin cumplir", "ejecuciones sin cumplir")}.`);
  return frases;
}

/* barras de % a tiempo (ramo, responsable, periodicidad, coordinación): cuántos quedan bajo la meta, el más bajo y dónde se concentra lo sin cumplir */
function lecturaBarras(filas, meta, {uno = "grupo", varios = "grupos", femenino = false} = {}) {
  const con = conDatos(filas);
  if (!con.length) return [];
  if (con.length === 1) return [`Solo hay ${femenino ? "una" : "un"} ${uno}: ${con[0].nombre}, con ${detalleGrupo(con[0])}; ${frenteMeta(pctATiempo(con[0]), meta)}.`];
  const debajo = con.filter(g => pctATiempo(g) < meta), bajo = masBajo(con);
  const todos = `${femenino ? "Las" : "Los"} ${con.length} ${varios}`;
  const frases = [!debajo.length ? `${todos} cumplen la meta de ${fmtPct(meta, 0)}.`
    : debajo.length === con.length ? `${todos} quedan por debajo de la meta de ${fmtPct(meta, 0)}.`
    : `${debajo.length} de ${con.length} ${varios} ${debajo.length === 1 ? "queda" : "quedan"} por debajo de la meta de ${fmtPct(meta, 0)}.`];
  frases.push(`Lo más bajo: ${bajo.nombre}, ${detalleGrupo(bajo)}${bajo["Sin cumplir"] ? `, con ${bajo["Sin cumplir"]} sin cumplir` : ""}.`);
  /* lo sin cumplir es lo que sigue escalando: si un solo grupo carga casi la mitad, se dice */
  const sinCumplir = con.reduce((s, g) => s + (g["Sin cumplir"] || 0), 0);
  const carga = con.reduce((a, b) => (b["Sin cumplir"] || 0) > (a["Sin cumplir"] || 0) ? b : a);
  if (sinCumplir >= 3 && carga["Sin cumplir"] / sinCumplir >= .4)
    frases.push(`${carga.nombre} concentra ${fmtPct(carga["Sin cumplir"] / sinCumplir, 0)} de lo sin cumplir (${carga["Sin cumplir"]} de ${sinCumplir}).`);
  return frases;
}

/* composición A tiempo / Tarde / Sin cumplir del periodo */
function lecturaComposicion(conteos, meta) {
  const total = totalDe(conteos);
  if (!total) return [];
  const pct = r => fmtPct((conteos[r] || 0) / total, 0);
  const frases = [`De ${plural(total, "ejecución", "ejecuciones")}, ${pct("A tiempo")} se cumplió a tiempo, ${pct("Tarde")} tarde y ${pct("Sin cumplir")} sigue sin cumplir; ${frenteMeta(pctATiempo(conteos), meta)}.`];
  if (conteos["Sin cumplir"]) frases.push(`${oracion(plural(conteos["Sin cumplir"], "ejecución vencida no se ha marcado", "ejecuciones vencidas no se han marcado"))} o espera la aprobación de la líder.`);
  return frases;
}

/* mapa de calor ramo por mes: el ramo que más meses quedó bajo la meta y la celda más baja */
function lecturaCalor(filas, columnas, celda, meta) {
  const porRamo = filas.map(f => {
    const meses = columnas.map(c => ({...celda(f, c), nombre: `${f.nombre} en ${c.nombre}`})).filter(g => totalDe(g));
    return {nombre: f.nombre, meses, debajo: meses.filter(g => pctATiempo(g) < meta).length};
  }).filter(r => r.meses.length);
  if (!porRamo.length) return [];
  const frases = [];
  const peor = porRamo.reduce((a, b) => b.debajo > a.debajo ? b : a);
  const siempre = porRamo.filter(r => !r.debajo).length;
  if (peor.debajo >= 2) frases.push(`${peor.nombre} quedó por debajo de la meta en ${peor.debajo} de ${plural(peor.meses.length, "mes", "meses")} con datos.`);
  frases.push(siempre === porRamo.length ? "Todos los ramos cumplieron la meta en todos los meses."
    : !siempre ? "Ningún ramo cumplió la meta en todos los meses con datos."
    : `${siempre} de ${porRamo.length} ramos cumplieron la meta en todos los meses con datos.`);
  const celdas = porRamo.flatMap(r => r.meses);
  const bajo = masBajo(celdas);
  if (pctATiempo(bajo) < meta) frases.push(`La celda más baja es ${bajo.nombre}: ${detalleGrupo(bajo)}.`);
  return frases;
}

/* ---------- datos para el asistente: lo mismo que se dibuja, con nombres de campo claros ---------- */
const pctRedondoLectura = v => v == null ? null : Math.round(v * 1000) / 10;
const filaDatos = g => ({nombre: g.nombre, evaluadas: totalDe(g), a_tiempo: g["A tiempo"] || 0, tarde: g.Tarde || 0, sin_cumplir: g["Sin cumplir"] || 0,
  pct_a_tiempo: pctRedondoLectura(pctATiempo(g))});

function datosGrafico(tipo, alcance, meta, grupos) {
  return {tipo, alcance, meta_pct: pctRedondoLectura(meta), grupos: grupos.filter(g => totalDe(g)).slice(0, 40).map(filaDatos)};
}

function datosCalor(alcance, meta, filas, columnas, celda) {
  return {tipo: "mapa de calor (ramo por mes)", alcance, meta_pct: pctRedondoLectura(meta),
    grupos: filas.flatMap(f => columnas.map(c => ({...celda(f, c), nombre: `${f.nombre} · ${c.nombre}`}))).filter(g => totalDe(g)).slice(0, 80).map(filaDatos)};
}

/* carga de los próximos meses: frente a qué se compara, el mes que viene más cargado y cuáles vienen pesados */
function lecturaCarga(carga, pesados, {conCerrados, normal, ref}) {
  const dia = v => v.toLocaleString("es-CO", {maximumFractionDigits: 1});
  const vienen = carga.filter(m => !m.referencia && m.total);
  if (!vienen.length) return [];
  const frases = [conCerrados
    ? `Lo normal son ${dia(normal)} vencimientos por día hábil, el promedio de ${plural(ref.length, "mes cerrado", "meses cerrados")}.`
    : `Todavía no hay meses cerrados con vencimientos para comparar; por ahora lo normal es el promedio de los meses con datos: ${dia(normal)} por día hábil.`];
  const mas = vienen.reduce((a, b) => b.porDia > a.porDia ? b : a);
  frases.push(`El mes con más carga es ${fmtMesLargo(mas.mes)}: ${dia(mas.porDia)} por día hábil (${mas.total} en ${mas.habiles} días hábiles).`);
  frases.push(pesados.length
    ? `${pesados.length === 1 ? "Viene pesado" : `Vienen ${pesados.length} meses pesados`}: ${pesados.map(m => `${fmtMesLargo(m.mes)} (${m.razones[0]})`).join("; ")}.`
    : "Ningún mes de los que vienen supera lo normal.");
  return frases;
}
