/* Arma el PowerPoint del reporte con PptxGenJS (js/vendor, licencia MIT), con los colores de la aplicación.
   Las gráficas son gráficas de PowerPoint (editables, con sus datos), no imágenes. La librería se carga solo al descargar. */
"use strict";

const PPT = {
  primario: "521380", secundario: "7F35B2", suave: "F6F0FA", borde: "E4E4EA", bordeSuave: "EFEFF3", hover: "FAF7FC",
  texto: "1C1C21", texto2: "5C5C66", texto3: "8B8B96", bien: "1F9D63", alerta: "E3A21A", mal: "D23A5F", fuente: "Arial",
};
const COLOR_PPT_RESULTADO = {"A tiempo": PPT.bien, "Tarde": PPT.alerta, "Sin cumplir": PPT.mal};
const ANCHO_PPT = 13.333;

let cargaPptx = null;
function cargarPptx() {
  if (window.PptxGenJS) return Promise.resolve();
  return cargaPptx ??= new Promise((ok, falla) => document.head.append(el("script", {src: "js/vendor/pptxgen.bundle.js", onload: ok,
    onerror: () => { cargaPptx = null; falla(new Error("No se pudo cargar el generador de PowerPoint.")); }})));
}

/* una frase con los porcentajes y los puntos en negrita (como el análisis de la pantalla) */
function corridasCifras(frase, opciones = {}) {
  return frase.split(/(\d+(?:[.,]\d+)?\s?%|\d+(?:[.,]\d+)? puntos)/)
    .map((parte, i) => ({text: parte, options: i % 2 ? {...opciones, bold: true, color: PPT.texto} : opciones}))
    .filter(c => c.text);
}
/* varias frases como viñetas: la viñeta va en la primera corrida de cada frase y el salto en la última */
function vinetas(frases, opciones = {}, vineta = {indent: 14}) {
  return frases.flatMap(frase => {
    const corridas = corridasCifras(frase, opciones);
    corridas[0].options = {...corridas[0].options, bullet: vineta, paraSpaceAfter: 8};
    corridas.at(-1).options = {...corridas.at(-1).options, breakLine: true};
    return corridas;
  });
}

const tituloDiapositiva = (s, titulo, nota) => {
  s.addText(titulo, {x: 0.6, y: 0.4, w: 12.1, h: 0.6, fontFace: PPT.fuente, fontSize: 24, bold: true, color: PPT.texto, margin: 0});
  if (nota) s.addText(nota, {x: 0.6, y: 0.98, w: 12.1, h: 0.35, fontFace: PPT.fuente, fontSize: 12, color: PPT.texto2, margin: 0});
};

function panelAnalisis(s, frases, {x, y, w, h}) {
  s.addShape("roundRect", {x, y, w, h, fill: {color: PPT.suave}, line: {color: PPT.suave}, rectRadius: 0.08});
  s.addText("ANÁLISIS", {x: x + 0.25, y: y + 0.2, w: w - 0.5, h: 0.3, fontFace: PPT.fuente, fontSize: 10, bold: true, color: PPT.primario, charSpacing: 1, margin: 0});
  s.addText(vinetas(frases, {fontFace: PPT.fuente, fontSize: 13, color: PPT.texto2}),
    {x: x + 0.2, y: y + 0.6, w: w - 0.4, h: h - 0.8, valign: "top", margin: 2, lineSpacingMultiple: 1.1});
}

const ejesBase = {
  /* nombres de las categorías y cifras en negrita para leerlas desde lejos */
  catAxisLabelColor: PPT.texto, catAxisLabelFontBold: true, dataLabelFontBold: true, valAxisLabelColor: PPT.texto2, valAxisLabelFontBold: true, catAxisLabelFontFace: PPT.fuente, valAxisLabelFontFace: PPT.fuente,
  catAxisLabelFontSize: 11, valAxisLabelFontSize: 10, valGridLine: {color: PPT.bordeSuave, size: 0.75}, catAxisLineShow: false, valAxisLineShow: false,
  legendFontFace: PPT.fuente, legendFontSize: 11, legendColor: PPT.texto2, dataLabelFontFace: PPT.fuente,
};

/* Regla: una cifra solo va dentro de su segmento si cabe. Un segmento pequeño (1 de 14) no alcanza para su número y PowerPoint
   no lo mueve: se montan unos sobre otros. Con un formato condicional el número se oculta cuando el segmento es más bajo que
   la letra; el eje queda fijo para que ese umbral sea exacto. */
function graficaMeses(p, s, g, caja) {
  const grupos = g.grupos;
  const maximo = Math.max(1, ...grupos.map(totalDe)), paso = maximo <= 10 ? 2 : maximo <= 25 ? 5 : maximo <= 60 ? 10 : 20;
  const tope = Math.ceil(maximo * 1.1 / paso) * paso, minimo = tope * 0.065;
  const etiquetas = grupos.map(m => `${m.corto}${totalDe(m) ? ` · ${fmtPct(pctATiempo(m), 0)}` : ""}`);
  s.addChart(p.ChartType.bar, RESULTADOS.map(r => ({name: r, labels: etiquetas, values: grupos.map(m => m[r] || 0)})), {...caja, ...ejesBase,
    barDir: "col", barGrouping: "stacked", barGapWidthPct: grupos.length < 3 ? 300 : grupos.length < 5 ? 150 : 70, chartColors: RESULTADOS.map(r => COLOR_PPT_RESULTADO[r]),
    showLegend: true, legendPos: "b", showValue: true, dataLabelFormatCode: `[<${minimo}]"";0`, dataLabelColor: "FFFFFF", dataLabelFontSize: 11,
    valAxisMinVal: 0, valAxisMaxVal: tope, valAxisMajorUnit: paso, valAxisLabelFormatCode: "0", valAxisTitle: "Ejecuciones", showValAxisTitle: false});
}

function graficaComposicion(p, s, g, caja) {
  const c = g.conteos;
  s.addChart(p.ChartType.doughnut, [{name: "Resultado", labels: RESULTADOS, values: RESULTADOS.map(r => c[r] || 0)}], {...caja, ...ejesBase,
    holeSize: 58, chartColors: RESULTADOS.map(r => COLOR_PPT_RESULTADO[r]), showLegend: true, legendPos: "b",
    showPercent: true, showValue: false, dataLabelFormatCode: '[<0.06]"";0%', dataLabelColor: "FFFFFF", dataLabelFontSize: 12, dataLabelFontBold: true});
}

/* barras horizontales de % a tiempo: dos series apiladas para pintar distinto lo que cumple y lo que no */
function graficaBarras(p, s, g, caja, meta) {
  const etiquetas = g.grupos.map(x => x.nombre), pct = g.grupos.map(x => pctATiempo(x) || 0);
  /* con pocos grupos la gráfica se achica y se centra: cada barra ocupa lo mismo que con muchos y no queda una barra gruesa */
  const alto = Math.min(caja.h, 1.3 + etiquetas.length * 0.55);
  caja = {...caja, y: caja.y + (caja.h - alto) / 2, h: alto};
  s.addChart(p.ChartType.bar, [
    {name: `Cumple la meta (${fmtPct(meta, 0)})`, labels: etiquetas, values: pct.map(v => v >= meta ? v : 0)},
    {name: "Por debajo de la meta", labels: etiquetas, values: pct.map(v => v < meta ? v : 0)},
  ], {...caja, ...ejesBase, barDir: "bar", barGrouping: "stacked", barGapWidthPct: 60, chartColors: [PPT.secundario, PPT.mal],
    catAxisOrientation: "maxMin", valAxisMaxVal: 1, valAxisMinVal: 0, valAxisMajorUnit: 0.25, valAxisLabelFormatCode: "0%",
    showValue: true, dataLabelFormatCode: '[<0.12]"";0%', dataLabelPosition: "inEnd", dataLabelColor: "FFFFFF", dataLabelFontSize: 10, dataLabelFontBold: true,
    showLegend: true, legendPos: "b"});
}

/* del lila claro (menos a tiempo) al morado (más a tiempo), como el mapa de calor de la pantalla */
function colorCalor(pct) {
  const de = [0xF6, 0xF0, 0xFA], a = [0x7F, 0x35, 0xB2];
  return de.map((v, i) => Math.round(v + (a[i] - v) * pct).toString(16).padStart(2, "0")).join("").toUpperCase();
}

function tablaCalor(s, g, caja) {
  const celda = (texto, extra = {}) => ({text: texto, options: {fontFace: PPT.fuente, fontSize: 11, align: "center", valign: "middle", color: PPT.texto2, ...extra}});
  const filas = [
    [celda("", {}), ...g.columnas.map(c => celda(c, {bold: true, color: PPT.texto2}))],
    ...g.filas.map(f => [celda(f.nombre, {align: "left", bold: true, color: PPT.texto}),
      ...f.celdas.map(c => c.pct == null ? celda("–", {fill: {color: "F0F0F3"}, color: PPT.texto3})
        : celda(fmtPct(c.pct, 0), {fill: {color: colorCalor(c.pct)}, bold: true, color: c.pct > 0.55 ? "FFFFFF" : PPT.texto}))]),
  ];
  const ancho1 = 2.4, resto = (caja.w - ancho1) / g.columnas.length;
  s.addTable(filas, {x: caja.x, y: caja.y, w: caja.w, colW: [ancho1, ...g.columnas.map(() => resto)],
    rowH: Math.min(0.5, caja.h / filas.length), border: {type: "solid", pt: 2, color: "FFFFFF"}});
}

function diapositivaGrafica(p, c, g) {
  const s = p.addSlide({masterName: "CONTENIDO"});
  const nota = {meses: "Ejecuciones según su fecha de vencimiento; en cada mes, el % a tiempo",
    composicion: `${plural(c.kpis.evaluadas, "ejecución evaluada", "ejecuciones evaluadas")} en el periodo`,
    calor: "% a tiempo por ramo y mes",
    barras: g.total > g.grupos?.length ? `% a tiempo, de menor a mayor · los ${g.grupos.length} más bajos de ${g.total}` : "% a tiempo, de menor a mayor"}[g.tipo];
  tituloDiapositiva(s, g.titulo, nota);
  const caja = {x: 0.5, y: 1.55, w: 8.1, h: 5.15};
  if (g.tipo === "meses") graficaMeses(p, s, g, caja);
  else if (g.tipo === "composicion") graficaComposicion(p, s, g, caja);
  else if (g.tipo === "calor") tablaCalor(s, g, {x: 0.6, y: 1.65, w: 7.9, h: 4.9});
  else graficaBarras(p, s, g, caja, c.meta);
  panelAnalisis(s, g.analisis, {x: 8.95, y: 1.6, w: 3.8, h: 5.1});
}

function portada(p, c) {
  const s = p.addSlide();
  s.background = {color: "FFFFFF"};
  s.addShape("rect", {x: 0, y: 0, w: 5.4, h: 7.5, fill: {color: PPT.primario}, line: {color: PPT.primario}});
  s.addShape("ellipse", {x: -1.6, y: 4.9, w: 4.6, h: 4.6, fill: {color: PPT.secundario, transparency: 40}, line: {color: PPT.secundario, transparency: 100}});
  s.addShape("ellipse", {x: 2.6, y: 5.9, w: 2.2, h: 2.2, fill: {color: PPT.secundario, transparency: 65}, line: {color: PPT.secundario, transparency: 100}});
  s.addText("CONTROL DE PROCESOS", {x: 0.7, y: 1.3, w: 4.4, h: 0.35, fontFace: PPT.fuente, fontSize: 12, bold: true, color: "DCC8EA", charSpacing: 2, margin: 0});
  s.addText("Reporte de cumplimiento", {x: 0.7, y: 1.75, w: 4.4, h: 1.6, fontFace: PPT.fuente, fontSize: 36, bold: true, color: "FFFFFF", valign: "top", margin: 0});
  s.addText(c.periodo, {x: 0.7, y: 3.45, w: 4.4, h: 0.5, fontFace: PPT.fuente, fontSize: 18, color: "FFFFFF", margin: 0});
  s.addImage({data: `image/png;base64,${LOGO_CORREO.logo.png}`, x: 6.2, y: 0.8, w: 1.55, h: 1.55 * LOGO_CORREO.logo.alto / LOGO_CORREO.logo.ancho});
  const dato = (nombre, valor, y) => s.addText([
    {text: nombre.toUpperCase(), options: {fontSize: 10, bold: true, color: PPT.texto3, charSpacing: 1, breakLine: true}},
    {text: valor, options: {fontSize: 16, color: PPT.texto}}], {x: 6.2, y, w: 6.4, h: 0.8, fontFace: PPT.fuente, valign: "top", margin: 0});
  dato("Alcance", c.ambito + (c.filtros.length ? ` · ${c.filtros.join(" · ")}` : ""), 2.6);
  dato("Meta", `${fmtPct(c.meta, 0)} de las ejecuciones a tiempo`, 3.55);
  dato("Preparado por", `${c.autor} · ${fmtFecha(c.generado)} de ${new Date(c.generado).getFullYear()}`, 4.5);
}

function resumenEjecutivo(p, c, textos) {
  const s = p.addSlide({masterName: "CONTENIDO"});
  tituloDiapositiva(s, "Resumen ejecutivo", `${c.periodo} · ${c.ambito}`);
  const k = c.kpis, tono = k.pct == null ? PPT.texto : k.pct >= c.meta ? PPT.bien : PPT.mal;
  const tarjetas = [
    {valor: fmtPct(k.pct), nombre: "A tiempo", detalle: k.pctPrevio == null ? `Meta ${fmtPct(c.meta, 0)}` : `Meta ${fmtPct(c.meta, 0)} · antes ${fmtPct(k.pctPrevio)}`, color: tono},
    {valor: fmtNum(k.evaluadas), nombre: "Ejecuciones evaluadas", detalle: "Con vencimiento en el periodo", color: PPT.texto},
    {valor: fmtNum(k.tarde), nombre: "Cumplidas tarde", detalle: k.tarde ? `Atraso promedio ${fmtDias(k.atrasoPromedio)}` : "Sin atrasos", color: k.tarde ? PPT.alerta : PPT.texto},
    {valor: fmtNum(k.sinCumplir), nombre: "Sin cumplir", detalle: "Vencidas sin marcar o aprobar", color: k.sinCumplir ? PPT.mal : PPT.texto},
    {valor: fmtNum(k.aDireccion), nombre: "Llegaron a dirección", detalle: `Más de ${fmtDias(k.diasDireccion)} de atraso`, color: k.aDireccion ? PPT.mal : PPT.texto},
  ];
  const gap = 0.2, ancho = (12.1 - gap * (tarjetas.length - 1)) / tarjetas.length;
  tarjetas.forEach((t, i) => {
    const x = 0.6 + i * (ancho + gap);
    s.addShape("roundRect", {x, y: 1.6, w: ancho, h: 1.55, fill: {color: "FFFFFF"}, line: {color: PPT.borde, width: 1}, rectRadius: 0.08});
    s.addText(t.nombre, {x: x + 0.2, y: 1.72, w: ancho - 0.4, h: 0.3, fontFace: PPT.fuente, fontSize: 11, color: PPT.texto2, margin: 0});
    s.addText(t.valor, {x: x + 0.2, y: 2.02, w: ancho - 0.4, h: 0.65, fontFace: PPT.fuente, fontSize: 30, bold: true, color: t.color, margin: 0});
    s.addText(t.detalle, {x: x + 0.2, y: 2.7, w: ancho - 0.4, h: 0.3, fontFace: PPT.fuente, fontSize: 10, color: PPT.texto3, margin: 0});
  });
  s.addText("MENSAJES CLAVE", {x: 0.6, y: 3.55, w: 6, h: 0.3, fontFace: PPT.fuente, fontSize: 10, bold: true, color: PPT.primario, charSpacing: 1, margin: 0});
  s.addText(vinetas(textos.mensajes, {fontFace: PPT.fuente, fontSize: 16, color: PPT.texto}, {type: "number", indent: 22}),
    {x: 0.6, y: 3.95, w: 12.1, h: 2.75, valign: "top", margin: 2, lineSpacingMultiple: 1.15});
}

function pendientes(p, c) {
  const s = p.addSlide({masterName: "CONTENIDO"});
  tituloDiapositiva(s, "Pendientes", c.totalPendientes > c.pendientes.length
    ? `Ejecuciones vencidas sin cumplir · las ${c.pendientes.length} con más atraso de ${c.totalPendientes}` : "Ejecuciones vencidas sin cumplir, de más a menos atraso");
  if (!c.pendientes.length) {
    s.addText("No hay ejecuciones vencidas sin cumplir en el periodo.", {x: 0.6, y: 1.8, w: 12, h: 0.5, fontFace: PPT.fuente, fontSize: 16, color: PPT.texto2});
    return;
  }
  /* tabla hecha con formas (las tablas de PowerPoint no redondean esquinas): tarjeta, encabezado morado, líneas finas y el nivel como etiqueta */
  const x0 = 0.6, y0 = 1.55, ancho = 12.1, altoEnc = 0.5, radio = 0.12, altoFila = Math.min(0.46, (4.6 - altoEnc) / c.pendientes.length);
  const columnas = [["Actividad", 4.6], ["Ramo", 1.75], ["Responsable", 2.05], ["Venció", 1.0], ["Atraso", 1.3], ["Nivel", 1.0]];
  const letra = c.pendientes.length > 8 ? 10 : 11;
  const xs = columnas.reduce((acc, [, w]) => [...acc, acc.at(-1) + w], [x0 + 0.2]);
  const alto = altoEnc + c.pendientes.length * altoFila + 0.08;
  s.addShape("roundRect", {x: x0, y: y0, w: ancho, h: alto, fill: {color: "FFFFFF"}, line: {color: PPT.borde, width: 1}, rectRadius: radio,
    shadow: {type: "outer", color: "3C1E5A", opacity: 0.12, blur: 8, offset: 2, angle: 90}});
  s.addShape("roundRect", {x: x0, y: y0, w: ancho, h: altoEnc, fill: {color: PPT.primario}, line: {color: PPT.primario}, rectRadius: radio});
  s.addShape("rect", {x: x0, y: y0 + altoEnc / 2, w: ancho, h: altoEnc / 2, fill: {color: PPT.primario}, line: {color: PPT.primario}});
  const texto = (t, i, y, h, extra = {}) => s.addText(t, {x: xs[i], y, w: columnas[i][1] - 0.1, h, fontFace: PPT.fuente, fontSize: letra, color: PPT.texto,
    valign: "middle", margin: 0, fit: "shrink", ...extra});
  columnas.forEach(([nombre], i) => texto(nombre, i, y0, altoEnc, {bold: true, color: "FFFFFF", fontSize: 11}));
  const NIVEL = {"Dirección": ["FBEDF1", "C21F4F"], "Líder": ["FDF3E2", "9A5B00"]};
  c.pendientes.forEach((x, i) => {
    const y = y0 + altoEnc + i * altoFila;
    if (i) s.addShape("line", {x: x0 + 0.2, y, w: ancho - 0.4, h: 0, line: {color: PPT.bordeSuave, width: 1}});
    texto([{text: `${x.id}  `, options: {bold: true, color: PPT.primario}}, {text: x.actividad}], 0, y, altoFila);
    texto(x.ramo, 1, y, altoFila, {color: PPT.texto2});
    texto(x.responsable, 2, y, altoFila);
    texto(fmtFecha(x.vence), 3, y, altoFila, {color: PPT.texto2});
    texto(fmtDias(x.atraso), 4, y, altoFila, {bold: true});
    const [fondo, color] = NIVEL[x.nivel] || ["F0F0F3", PPT.texto2];
    s.addShape("roundRect", {x: xs[5], y: y + (altoFila - 0.28) / 2, w: 0.95, h: 0.28, fill: {color: fondo}, line: {color: fondo}, rectRadius: 0.14});
    s.addText(x.nivel || "Analista", {x: xs[5], y: y + (altoFila - 0.28) / 2, w: 0.95, h: 0.28, fontFace: PPT.fuente, fontSize: 10, bold: true, color,
      align: "center", valign: "middle", margin: 0});
  });
  const una = c.totalPendientes === 1, dir = c.pendientesEnDireccion;
  s.addText(`${plural(c.totalPendientes, "ejecución vencida sin cumplir", "ejecuciones vencidas sin cumplir")}${dir ? ` · ${dir === 1 ? (una ? "ya llegó" : "1 ya llegó") : `${dir} ya llegaron`} a la Dirección` : ""}. `
    + (una ? "Sigue escalando hasta que se marque y se apruebe." : "Siguen escalando hasta que se marquen y se aprueben."),
    {x: x0, y: y0 + alto + 0.2, w: ancho, h: 0.35, fontFace: PPT.fuente, fontSize: 11, color: PPT.texto3, margin: 0});
}

function recomendaciones(p, c, textos) {
  const s = p.addSlide({masterName: "CONTENIDO"});
  tituloDiapositiva(s, "Qué revisar", "Acciones sugeridas a partir de las cifras del periodo");
  const alto = Math.min(0.95, 4.6 / Math.max(textos.recomendaciones.length, 1));
  textos.recomendaciones.forEach((r, i) => {
    const y = 1.6 + i * (alto + 0.15);
    s.addShape("roundRect", {x: 0.6, y, w: 12.1, h: alto, fill: {color: PPT.suave}, line: {color: PPT.suave}, rectRadius: 0.08});
    s.addShape("ellipse", {x: 0.85, y: y + alto / 2 - 0.22, w: 0.44, h: 0.44, fill: {color: PPT.primario}, line: {color: PPT.primario}});
    s.addText(String(i + 1), {x: 0.85, y: y + alto / 2 - 0.22, w: 0.44, h: 0.44, fontFace: PPT.fuente, fontSize: 14, bold: true, color: "FFFFFF", align: "center", valign: "middle", margin: 0});
    s.addText(corridasCifras(r, {fontFace: PPT.fuente, fontSize: 15, color: PPT.texto}), {x: 1.55, y, w: 10.95, h: alto, valign: "middle", margin: 0});
  });
  const autoria = textos.modelo ? `Mensajes y recomendaciones redactados con el asistente (${textos.modelo}) y revisados por ${c.autor}.` : "";
  s.addText(`Las cifras las calcula Control de Procesos con las mismas reglas de la pantalla. Las causas posibles son hipótesis para confirmar con el equipo. ${autoria}`.trim(),
    {x: 0.6, y: 6.35, w: 12.1, h: 0.45, fontFace: PPT.fuente, fontSize: 10, color: PPT.texto3, italic: true, margin: 0});
}

/* textos = {mensajes, recomendaciones, modelo}: los que la persona dejó en la vista previa */
async function descargarPresentacion(c, textos) {
  await cargarPptx();
  const p = new window.PptxGenJS();
  p.layout = "LAYOUT_WIDE";
  p.author = c.autor;
  p.company = "WTW";
  p.title = `Reporte de cumplimiento · ${c.periodo}`;
  p.defineSlideMaster({title: "CONTENIDO", background: {color: "FFFFFF"},
    objects: [
      {rect: {x: 0, y: 0, w: ANCHO_PPT, h: 0.08, fill: {color: PPT.primario}, line: {color: PPT.primario}}},
      {line: {x: 0.6, y: 6.95, w: 12.1, h: 0, line: {color: PPT.bordeSuave, width: 1}}},
      {text: {text: `Control de Procesos · ${c.periodo} · ${c.ambito}`, options: {x: 0.6, y: 7.0, w: 8, h: 0.3, fontFace: PPT.fuente, fontSize: 9, color: PPT.texto3, margin: 0}}},
      {image: {data: `image/png;base64,${LOGO_CORREO.logo.png}`, x: 11.95, y: 7.02, w: 0.75, h: 0.75 * LOGO_CORREO.logo.alto / LOGO_CORREO.logo.ancho}},
    ],
    slideNumber: {x: 11.2, y: 7.0, w: 0.5, h: 0.3, fontFace: PPT.fuente, fontSize: 9, color: PPT.texto3}});

  portada(p, c);
  resumenEjecutivo(p, c, textos);
  for (const g of c.graficas) diapositivaGrafica(p, c, g);
  pendientes(p, c);
  recomendaciones(p, c, textos);
  const nombre = `Reporte de cumplimiento - ${c.periodo.replace(/[\\/:*?"<>|]/g, "-")}.pptx`;
  await p.writeFile({fileName: nombre});
  return nombre;
}
