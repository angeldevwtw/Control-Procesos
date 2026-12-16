/* Reporte para directivos (mensual o semanal): contenido, HTML y texto plano. Las gráficas son barras hechas con tablas
   y colores, que Outlook de escritorio sí muestra (no admite SVG ni imágenes generadas en el navegador). No usa la pantalla. */
"use strict";

const tonoMeta = (pct, meta) => pct == null ? "neutro" : pct >= meta ? "bien" : "mal";

function contenidoDirectivo(correo) {
  const d = datosDirectivo(correo.periodo, correo.rango), meta = d.meta;
  const periodoTexto = {mensual: fmtMesLargo(d.mes), semanal: `${fmtMesLargo(d.mes)} hasta el ${fmtFecha(APP.ahora)}`, rango: fmtRango(d.desde, d.hasta)}[d.periodo];
  const ambito = APP.usuario.coordinacion ? `coordinación ${APP.usuario.coordinacion}` : "todas las coordinaciones";
  const conBarras = (grupos, detalle) => grupos.map(g => ({nombre: g.clave, pct: g.pct, detalle: detalle(g)}));
  const evaluadasDe = g => totalDe(g);
  const maxCarga = Math.max(1, ...d.carga.map(m => m.porDia));
  const pesado = new Set(d.pesados.map(m => m.mes));
  return {
    tipo: "directivo",
    asunto: `[Control de procesos] ${d.periodo === "rango" ? d.nombre : `${d.nombre} de cumplimiento`} · ${periodoTexto}: ${fmtPct(d.pct)} a tiempo`,
    preencabezado: lecturaDirectivo(d)[0],
    etiqueta: {texto: d.nombre, tono: tonoMeta(d.pct, meta) === "bien" ? "bien" : "alerta"},
    titulo: `Cumplimiento ${{mensual: "del mes", semanal: "en lo corrido del mes", rango: periodoTexto}[d.periodo]}: ${fmtPct(d.pct)} a tiempo`,
    subtitulo: `${oracion(periodoTexto)} · ${ambito} · meta ${fmtPct(meta, 0)}`,
    saludo: saludo(correo.para),
    intro: "Este es el resumen del cumplimiento de las actividades periódicas, con lo que conviene mirar antes de que escale.",
    kpis: [
      {valor: fmtPct(d.pct), nombre: "A tiempo", tono: tonoMeta(d.pct, meta)},
      {valor: fmtNum(d.evaluadas), nombre: "Ejecuciones evaluadas", tono: "neutro"},
      {valor: fmtNum(d.conteo.Tarde), nombre: "Cumplidas tarde", tono: d.conteo.Tarde ? "alerta" : "neutro"},
      {valor: fmtNum(d.aDireccion), nombre: "Llegaron a dirección", tono: d.aDireccion ? "mal" : "neutro"},
    ],
    lectura: lecturaDirectivo(d),
    meta,
    tendencia: d.tendencia.map(t => ({nombre: fmtMes(t.clave), pct: t.pct, detalle: ""})),
    ramos: conBarras(d.ramos, g => `${evaluadasDe(g)} ejec.`),
    responsables: conBarras(d.responsables.filter(g => g.pct < meta), g => `${g.Tarde} tarde · ${g["Sin cumplir"]} sin cumplir`),
    carga: d.carga.filter(m => !m.referencia).map(m => ({nombre: `${fmtMes(m.mes)}${m.actual ? " (actual)" : ""}`, valor: m.porDia / maxCarga,
      texto: `${m.total} · ${m.porDia.toLocaleString("es-CO", {maximumFractionDigits: 1})}/día`, tono: pesado.has(m.mes) ? "alerta" : "info"})),
    cargaNormal: (d.carga.filter(m => m.referencia).reduce((s, m) => s + m.porDia, 0) / MESES_REFERENCIA).toLocaleString("es-CO", {maximumFractionDigits: 1}),
    pesados: d.pesados.map(m => ({nombre: oracion(fmtMesLargo(m.mes)), razones: m.razones})),
    pendientes: d.pendientes.length ? [{nivel: `Vencidas sin cumplir hoy · las más antiguas`, tono: "mal", filas: d.pendientes.slice(0, 5).map(e => ({
      titulo: `${e.act.ramo} · ${e.act.proceso}`, responsable: e.act.responsables.join(", "), vence: fmtFecha(e.vence), atraso: fmtDias(e.atraso)}))}] : [],
    totalPendientes: d.pendientes.length,
    riesgo: d.riesgo.slice(0, 5).map(filaRiesgo),
    porCompletar: d.porCompletar,
    cierre: `El detalle de cada actividad está en la herramienta, en Reportes y en Alertas. ${d.periodo === "rango"
      ? `Reporte generado el ${fmtFecha(APP.ahora)} por ${APP.usuario.nombre}.`
      : `Este reporte sale solo ${d.periodo === "mensual" ? "el primer día hábil de cada mes" : "el primer día hábil de cada semana"}.`}`,
  };
}

/* ---------- HTML ---------- */
const tituloSeccion = (t, nota = "") => `<div style="padding:22px 0 8px;${texto(0, {tam: 12, color: CORREO_COLOR.texto3, peso: 700, extra: "text-transform:uppercase;letter-spacing:.5px;"})}">${esc(t)}${nota ? `<span style="text-transform:none;letter-spacing:0;font-weight:400;"> · ${esc(nota)}</span>` : ""}</div>`;

function bloqueKpis(kpis) {
  return tabla(`<tr>${kpis.map((k, i) => {
    const t = CORREO_TONO[k.tono];
    return `<td width="25%" valign="top" style="padding:${i === 0 ? "0 6px 0 0" : i === kpis.length - 1 ? "0 0 0 6px" : "0 3px"};"><div style="background:${t.fondo};padding:12px 12px;">
      <div style="${texto(0, {tam: 22, color: t.texto, peso: 700, alto: 1.1})}">${esc(k.valor)}</div>
      <div style="${texto(0, {tam: 12, color: CORREO_COLOR.texto2, alto: 1.3})}">${esc(k.nombre)}</div></div></td>`;
  }).join("")}</tr>`);
}

/* barra horizontal: proporción entre 0 y 1, del color del tono */
const barra = (proporcion, tono) => {
  const p = Math.max(0, Math.min(100, Math.round(proporcion * 100)));
  return tabla(`<tr>${p ? `<td width="${p}%" style="height:10px;line-height:10px;font-size:0;background:${CORREO_TONO[tono].barra};">&nbsp;</td>` : ""}${p < 100 ? `<td style="height:10px;line-height:10px;font-size:0;background:${CORREO_COLOR.linea};">&nbsp;</td>` : ""}</tr>`);
};

function filasBarras(filas) {
  return tabla(filas.map(f => `<tr>
    <td width="150" valign="middle" style="padding:5px 10px 5px 0;${texto(0, {tam: 13})}">${esc(f.nombre)}${f.detalle ? `<div style="${texto(0, {tam: 11, color: CORREO_COLOR.texto3, alto: 1.3})}">${esc(f.detalle)}</div>` : ""}</td>
    <td valign="middle" style="padding:5px 0;">${barra(f.valor, f.tono)}</td>
    <td width="96" valign="middle" align="right" style="padding:5px 0 5px 10px;white-space:nowrap;${texto(0, {tam: 13, color: CORREO_TONO[f.tono].texto, peso: 700})}">${esc(f.texto)}</td>
  </tr>`).join(""));
}

const barrasPctCorreo = (filas, meta) => filasBarras(filas.map(f => ({...f, valor: f.pct ?? 0, tono: tonoMeta(f.pct, meta), texto: fmtPct(f.pct, 0)})));

function bloqueLectura(frases) {
  return tabla(`<tr><td style="background:${CORREO_COLOR.suave};border-left:4px solid ${CORREO_COLOR.serie};padding:14px 16px;">
    ${frases.map(f => `<p style="margin:0 0 6px;${texto(0, {tam: 14})}">${esc(f)}</p>`).join("")}</td></tr>`);
}

function bloquePesados(pesados) {
  return pesados.map(m => `<div style="padding:8px 12px;margin-bottom:8px;background:${CORREO_TONO.alerta.fondo};">
    <div style="${texto(0, {tam: 13, color: CORREO_TONO.alerta.texto, peso: 700})}">${esc(m.nombre)}</div>
    ${m.razones.map(r => `<div style="${texto(0, {tam: 13, color: CORREO_COLOR.texto, alto: 1.45})}">• ${esc(r)}</div>`).join("")}</div>`).join("");
}

function cuerpoDirectivo(c) {
  const fila = contenido => `<tr><td style="padding:0 36px 4px;">${contenido}</td></tr>`;
  const metaNota = `verde cumple la meta de ${fmtPct(c.meta, 0)}`;
  return [
    fila(bloqueKpis(c.kpis)),
    fila(tituloSeccion("Lectura") + bloqueLectura(c.lectura)),
    fila(tituloSeccion("Tendencia · % a tiempo", metaNota) + barrasPctCorreo(c.tendencia, c.meta)),
    fila(tituloSeccion("Por ramo", "de menor a mayor") + barrasPctCorreo(c.ramos, c.meta)),
    c.responsables.length ? fila(tituloSeccion("Responsables por debajo de la meta") + barrasPctCorreo(c.responsables, c.meta)) : "",
    c.carga.length ? fila(tituloSeccion("Carga de los próximos meses", `vencimientos y por día hábil; lo normal: ${c.cargaNormal}/día`) + filasBarras(c.carga)
      + (c.pesados.length ? `<div style="padding-top:10px;">${bloquePesados(c.pesados)}</div>`
        : `<div style="padding-top:8px;${texto(0, {tam: 13, color: CORREO_COLOR.texto2})}">Ningún mes de los que vienen trae más carga de lo normal.</div>`)) : "",
    c.pendientes.length ? fila(bloqueGrupos(c.pendientes)
      + (c.totalPendientes > 5 ? `<div style="padding-top:6px;${texto(0, {tam: 12, color: CORREO_COLOR.texto3})}">…y ${c.totalPendientes - 5} más en Alertas.</div>` : "")) : "",
    c.riesgo.length ? fila(bloqueGrupos([{nivel: "En riesgo · vienen saliendo tarde", tono: "neutro", filas: c.riesgo}])) : "",
    c.porCompletar.fechas || c.porCompletar.filial ? fila(`<div style="padding-top:16px;${texto(0, {tam: 12, color: CORREO_COLOR.texto3})}">Por completar en el check list: `
      + [c.porCompletar.fechas ? `${c.porCompletar.fechas} de ${c.porCompletar.total} con fecha de entrega por confirmar` : "",
        c.porCompletar.filial ? `${c.porCompletar.filial} sin la filial que las hace` : ""].filter(Boolean).join(" y ") + ".</div>") : "",
  ].join("");
}

/* ---------- texto plano ---------- */
function textoDirectivo(c) {
  const pct = f => `${f.nombre}: ${fmtPct(f.pct, 0)}`;
  return [
    ...c.kpis.map(k => `${k.nombre}: ${k.valor}`), "",
    ...c.lectura, "",
    "TENDENCIA: " + c.tendencia.map(pct).join(" · "),
    "POR RAMO: " + c.ramos.map(pct).join(" · "),
    ...(c.responsables.length ? ["DEBAJO DE LA META: " + c.responsables.map(pct).join(" · ")] : []), "",
    ...(c.carga.length ? ["CARGA DE LOS PRÓXIMOS MESES: " + c.carga.map(m => `${m.nombre} ${m.texto}`).join(" · ")] : []),
    ...c.pesados.flatMap(m => [`${m.nombre}:`, ...m.razones.map(r => `- ${r}`)]), "",
    ...c.pendientes.flatMap(g => [g.nivel.toUpperCase(), ...g.filas.map(f => `- ${f.titulo} · ${f.responsable} · vencía ${f.vence} · ${f.atraso} de atraso`)]),
  ];
}
