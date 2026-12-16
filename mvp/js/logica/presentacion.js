/* Presentación del reporte: qué va en cada diapositiva, con las mismas reglas y filtros del tablero de Reportes.
   Las cifras, las gráficas y su análisis salen de aquí (reglas); el asistente solo redacta los mensajes clave y las
   recomendaciones, y la persona los revisa antes de descargar. */
"use strict";

const MAX_BARRAS_PRESENTACION = 12;
const MAX_PENDIENTES_PRESENTACION = 12;

function contenidoPresentacion(u, f) {
  const meta = APP.estado.meta, periodo = periodoReporte(f.periodo, f.rango), base = periodo.base;
  const lista = aplicar(base, f);
  const previa = !f.mes && periodo.previa ? aplicar(periodo.previa, {...f, mes: ""}) : null;
  const filtros = Object.keys(DIMENSIONES).filter(k => f[k]).map(k => `${DIMENSIONES[k].nombre}: ${DIMENSIONES[k].texto?.(f[k]) ?? f[k]}`);

  const conteo = contarResultados(lista), evaluadas = totalDe(conteo), pct = evaluadas ? conteo["A tiempo"] / evaluadas : null;
  const cp = previa && contarResultados(previa), pctPrevio = cp && totalDe(cp) ? cp["A tiempo"] / totalDe(cp) : null;
  const tardias = lista.filter(e => e.resultado === "Tarde");

  const porMes = agruparPor(aplicar(base, f, "mes"), e => e.mes);
  const columnas = periodo.meses.map(m => ({...(porMes.find(g => g.clave === m) || {}), clave: m, nombre: fmtMesLargo(m), corto: fmtMes(m)}));
  const barras = (clave, texto = v => v) => agruparPor(aplicar(base, f, clave), VALOR_DIMENSION[clave])
    .map(g => ({...g, nombre: texto(g.clave)})).sort((a, b) => a.pct - b.pct);
  const grafBarras = (clave, titulo, nombres, texto) => {
    const grupos = barras(clave, texto);
    return {tipo: "barras", titulo, grupos: grupos.slice(0, MAX_BARRAS_PRESENTACION), total: grupos.length, analisis: lecturaBarras(grupos, meta, nombres)};
  };
  const resultado = contarResultados(aplicar(base, f, "resultado"));
  const conMes = aplicar(base, f, "mes"), ramos = [...new Set(conMes.map(e => e.act.ramo))].sort();
  const celdas = new Map(agruparPor(conMes, e => `${e.act.ramo}|${e.mes}`).map(g => [g.clave, g]));
  const filasCalor = ramos.map(r => ({clave: r, nombre: r})), celda = (fr, col) => celdas.get(`${fr.clave}|${col.clave}`) || {};

  const graficas = [
    {tipo: "meses", titulo: "Cumplimiento por mes", grupos: columnas, analisis: lecturaMeses(columnas, meta, iso(APP.ahora).slice(0, 7))},
    {tipo: "composicion", titulo: "Resultado del periodo", conteos: resultado, analisis: lecturaComposicion(resultado, meta)},
    grafBarras("ramo", "Cumplimiento por ramo", {uno: "ramo", varios: "ramos"}),
    grafBarras("responsable", "Cumplimiento por responsable", {uno: "responsable", varios: "responsables"}),
    u.coordinacion ? null : grafBarras("coordinacion", "Cumplimiento por coordinación", {uno: "coordinación", varios: "coordinaciones", femenino: true}),
    grafBarras("periodicidad", "Cumplimiento por periodicidad", {uno: "periodicidad", varios: "periodicidades", femenino: true}, v => PERIODICIDADES[v]),
    ramos.length && columnas.length > 1 ? {tipo: "calor", titulo: "Ramo por mes", filas: ramos.map(r => ({nombre: r, celdas: columnas.map(col => {
      const g = celda({clave: r}, col);
      return {evaluadas: totalDe(g), pct: totalDe(g) ? pctATiempo(g) : null};
    })})), columnas: columnas.map(c => c.corto), analisis: lecturaCalor(filasCalor, columnas, celda, meta)} : null,
  ].filter(g => g && g.analisis.length);

  const sinCumplir = lista.filter(e => e.resultado === "Sin cumplir").sort((a, b) => b.atraso - a.atraso);
  return {
    periodo: periodo.nombre, desde: periodo.desde, hasta: periodo.hasta, meta,
    ambito: u.coordinacion ? `Coordinación ${u.coordinacion}` : "Todas las coordinaciones",
    filtros, autor: u.nombre, generado: APP.ahora,
    kpis: {pct, pctPrevio, evaluadas, aTiempo: conteo["A tiempo"], tarde: conteo.Tarde, sinCumplir: conteo["Sin cumplir"],
      atrasoPromedio: tardias.length ? tardias.reduce((s, e) => s + e.atraso, 0) / tardias.length : 0,
      aDireccion: lista.filter(e => e.nivel === "Dirección").length, diasDireccion: APP.estado.escalamiento.direccion},
    graficas,
    pendientes: sinCumplir.slice(0, MAX_PENDIENTES_PRESENTACION).map(e => ({id: e.act.id, actividad: e.act.actividad, ramo: e.act.ramo,
      responsable: VALOR_DIMENSION.responsable(e), vence: e.vence, atraso: e.atraso, nivel: e.nivel})),
    totalPendientes: sinCumplir.length, pendientesEnDireccion: sinCumplir.filter(e => e.nivel === "Dirección").length,
    ...textosPorReglas(lista, conteo, pct, pctPrevio, meta, graficas),
  };
}

const puntosDe = v => `${Math.abs(Math.round(v * 1000) / 10).toLocaleString("es-CO")} puntos`;

/* mensajes clave y recomendaciones sin modelo: siempre salen, el asistente solo los puede reescribir */
function textosPorReglas(lista, conteo, pct, pctPrevio, meta, graficas) {
  if (pct == null) return {mensajes: ["No hay ejecuciones con vencimiento en el periodo y los filtros elegidos."], recomendaciones: []};
  const bajoMeta = g => totalDe(g) >= MIN_EVALUADAS && g.pct < meta;
  const de = titulo => graficas.find(g => g.titulo === titulo)?.grupos.find(bajoMeta);
  const ramo = de("Cumplimiento por ramo"), responsable = de("Cumplimiento por responsable");
  const aDireccion = lista.filter(e => e.resultado === "Sin cumplir" && e.nivel === "Dirección").length;
  const sin = conteo["Sin cumplir"], tarde = conteo.Tarde;

  const mensajes = [
    `${fmtPct(pct)} a tiempo de ${plural(totalDe(conteo), "ejecución", "ejecuciones")}: ${pct >= meta ? "cumple" : `${puntosDe(meta - pct)} por debajo de`} la meta de ${fmtPct(meta, 0)}`
      + (pctPrevio == null ? "." : pct === pctPrevio ? ", igual que el periodo anterior." : `; ${pct > pctPrevio ? "sube" : "baja"} ${puntosDe(pct - pctPrevio)} frente al periodo anterior.`),
    ramo ? `El ramo más bajo es ${ramo.nombre}: ${fmtPct(ramo.pct)} a tiempo (${ramo["A tiempo"]} de ${totalDe(ramo)}).`
      : "Ningún ramo con datos suficientes queda por debajo de la meta.",
    sin ? `${oracion(plural(sin, "ejecución sigue", "ejecuciones siguen"))} sin cumplir${aDireccion ? `; ${aDireccion === 1 ? "1 ya llegó" : `${aDireccion} ya llegaron`} a la Dirección` : ""}.`
      : tarde ? `No quedan vencidas sin cumplir; ${plural(tarde, "se cumplió tarde", "se cumplieron tarde")}.` : "Todo lo exigible se cumplió a tiempo.",
  ];
  const recomendaciones = [
    sin ? (sin === 1 ? "Cerrar la ejecución sin cumplir (ver Pendientes)." : `Cerrar las ${sin} ejecuciones sin cumplir, empezando por las de más atraso (ver Pendientes).`) : null,
    ramo ? `Revisar con el equipo los procesos de ${ramo.nombre} para ver cuáles bajan el cumplimiento.` : null,
    responsable ? `Revisar con ${responsable.nombre} la carga y los insumos de sus actividades (${fmtPct(responsable.pct)} a tiempo).` : null,
    tarde ? `Revisar ${tarde === 1 ? "la cumplida tarde" : `las ${tarde} cumplidas tarde`} para confirmar si las fechas de entrega son realistas.` : null,
  ].filter(Boolean);
  return {mensajes, recomendaciones: recomendaciones.length ? recomendaciones : ["Mantener el seguimiento: el periodo cumple la meta."]};
}

/* ---------- redacción con el asistente ---------- */

/* solo cifras ya calculadas: el modelo no consulta la base */
function datosParaRedactar(c) {
  const grupo = g => ({nombre: g.nombre, evaluadas: totalDe(g), a_tiempo: g["A tiempo"] || 0, tarde: g.Tarde || 0, sin_cumplir: g["Sin cumplir"] || 0,
    pct_a_tiempo: totalDe(g) ? Math.round(pctATiempo(g) * 1000) / 10 : null});
  return {
    periodo: c.periodo, ambito: c.ambito, filtros: c.filtros, meta_pct: Math.round(c.meta * 100),
    resumen: {pct_a_tiempo: c.kpis.pct == null ? null : Math.round(c.kpis.pct * 1000) / 10,
      pct_periodo_anterior: c.kpis.pctPrevio == null ? null : Math.round(c.kpis.pctPrevio * 1000) / 10,
      evaluadas: c.kpis.evaluadas, a_tiempo: c.kpis.aTiempo, tarde: c.kpis.tarde, sin_cumplir: c.kpis.sinCumplir, llegaron_a_direccion: c.kpis.aDireccion},
    graficas: c.graficas.map(g => ({titulo: g.titulo, analisis: g.analisis, ...(g.grupos ? {grupos: g.grupos.filter(x => totalDe(x)).map(grupo)} : {})})),
    pendientes: {total: c.totalPendientes, mas_atrasadas: c.pendientes.slice(0, 5).map(p => ({actividad: `${p.id} ${p.actividad}`, responsable: p.responsable, dias_habiles_atraso: p.atraso}))},
  };
}

function instruccionesPresentacion(u) {
  return [
    `Eres el asistente de Control de Procesos y escribes para ${u.nombre} los textos de una presentación de cumplimiento para la dirección.`,
    "Con solo los datos que te doy, devuelve únicamente un JSON con esta forma, sin texto antes ni después:",
    '{"mensajes": ["…", "…", "…"], "recomendaciones": ["…", "…", "…"]}',
    "- mensajes: exactamente 3 frases, de máximo 30 palabras cada una, con lo más importante del periodo frente a la meta.",
    "- recomendaciones: de 2 a 4 acciones concretas, de máximo 30 palabras cada una, que empiecen con un verbo.",
    "- Usa solo cifras, nombres de personas, ramos y actividades que aparezcan en los datos. No inventes nada.",
    "- Los porcentajes con coma decimal (85,5%). Las diferencias en puntos.",
    "- Si mencionas una causa, preséntala como hipótesis para confirmar con el equipo; los datos no dicen por qué pasó.",
    "- Español de Colombia, tono profesional y directo, sin adjetivos de relleno.",
  ].join("\n");
}

/* saca el JSON de la respuesta del modelo (puede venir en un bloque ``` o con texto alrededor) */
function leerRedaccion(texto) {
  const inicio = texto.indexOf("{"), fin = texto.lastIndexOf("}");
  if (inicio < 0 || fin <= inicio) return null;
  try {
    const r = JSON.parse(texto.slice(inicio, fin + 1));
    const lista = v => Array.isArray(v) ? v.map(x => String(x).trim()).filter(Boolean) : [];
    const mensajes = lista(r.mensajes).slice(0, 4), recomendaciones = lista(r.recomendaciones).slice(0, 5);
    return mensajes.length && recomendaciones.length ? {mensajes, recomendaciones} : null;
  } catch { return null; }
}
