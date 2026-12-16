/* Inicio: lo urgente del día para el analista; lo escalado y el cumplimiento del equipo para el líder y la dirección. */
"use strict";

const primerNombre = u => u.rol === "direccion" ? "Dirección" : u.nombre.split(" ")[0];

function columnasHistoria(lista) {
  const porMes = agruparPor(lista.filter(e => e.exigible), e => e.mes);
  return mesesDe(1 - MESES_HISTORIA, 0).map(m => ({...(porMes.find(g => g.clave === m) || {}), clave: m, nombre: fmtMesLargo(m), corto: fmtMes(m)}));
}

/* columnas de los últimos meses con su lectura y Preguntar */
function graficoHistoria(titulo, nota, grupos, alClic) {
  const meta = APP.estado.meta;
  return tarjetaGrafico(titulo, nota, columnasResultado(grupos, {alClic}),
    {lectura: lecturaMeses(grupos, meta), datos: datosGrafico("columnas por mes", `últimos ${MESES_HISTORIA} meses`, meta, grupos)});
}

function irAReportes(filtros) {
  Object.assign(APP.reportes, {coordinacion: "", ramo: "", proceso: "", responsable: "", periodicidad: "", resultado: "", mes: "", periodo: "mes"}, filtros);
  irA("reportes");
}

/* doble check: lo que el equipo marcó y espera la aprobación de quien entra */
function tarjetaPorRevisar(c, revisar) {
  if (revisar.length) c.append(tarjeta(`Por revisar · ${revisar.length}`, "Tu equipo las marcó: apruébalas o devuélvelas. Cuentan como cumplidas el día que las apruebes",
    el("div", {class: "caja"}, revisar.slice(0, 15).map(filaAgenda)), {clase: "sin-relleno", accion: revisar.length > 15 ? el("button", {class: "boton texto", onclick: () => irA("alertas")}, `Ver las ${revisar.length}`) : null}));
}

/* lo que la líder le devolvió y sigue sin marcar */
const devueltas = todas => todas.filter(e => e.devoluciones.length && !e.cumplimiento && !e.porRevisar);

function inicioAnalista(c, u) {
  const todas = ejecucionesVisibles();
  const vencidas = todas.filter(e => e.estado === "Vencida").sort((a, b) => a.vence - b.vence);
  const hoy = todas.filter(e => e.estado === "Vence hoy");
  const limite = iso(sumarDiasHabiles(APP.ahora, 5));
  const proximas = todas.filter(e => e.estado === "Próxima a vencer" && iso(e.vence) <= limite).sort((a, b) => a.vence - b.vence);
  const mes = contarResultados(ejecucionesDelMes(0)), totalMes = totalDe(mes);

  tituloPagina(c, `Hola, ${primerNombre(u)}`, "Esto es lo que tienes pendiente según la periodicidad de tus procesos");
  c.append(el("div", {class: "kpis"},
    kpi("Para hoy", fmtNum(hoy.length), "vencen hoy", {clase: hoy.length ? "alerta" : "", alClic: () => { Object.assign(APP.agenda, {mes: 0, estado: "Vence hoy"}); irA("agenda"); }}),
    kpi("Vencidas", fmtNum(vencidas.length), vencidas.some(e => e.nivel !== "Analista") ? "algunas ya escalaron a tu líder" : "sin marcar", {clase: vencidas.length ? "mal" : "bien", alClic: () => irA("alertas")}),
    kpi("Próximos 5 días", fmtNum(proximas.length), "ejecuciones por venir"),
    kpi("A tiempo este mes", fmtPct(totalMes ? mes["A tiempo"] / totalMes : null), `meta ${fmtPct(APP.estado.meta, 0)}`, {clase: totalMes && mes["A tiempo"] / totalMes >= APP.estado.meta ? "bien" : "alerta"})));

  const urgentes = [...vencidas, ...hoy];
  const conDevolucion = devueltas(todas).filter(e => aCargoDe(e, u.nombre));
  if (conDevolucion.length) c.append(tarjeta(`Te devolvieron · ${conDevolucion.length}`, "La líder pidió ajustes: ábrelas para ver el comentario y vuelve a marcarlas",
    el("div", {class: "caja"}, conDevolucion.map(filaAgenda)), {clase: "sin-relleno"}));
  tarjetaPorRevisar(c, alertasDe(u).revisar);
  c.append(el("div", {class: "rejilla r-2-1"},
    el("div", {class: "pila-tarjetas"},
      tarjeta("Por hacer hoy", urgentes.length ? "Lo vencido primero; al marcarlo deja de escalar" : null,
        urgentes.length ? el("div", {class: "caja"}, urgentes.slice(0, 20).map(filaAgenda)) : vacio("Nada vencido ni para hoy. Buen trabajo."), {clase: "sin-relleno"}),
      tarjeta("Próximos 5 días hábiles", null, proximas.length ? el("div", {class: "caja"}, proximas.slice(0, 15).map(filaAgenda)) : vacio("Sin vencimientos en los próximos días."), {clase: "sin-relleno"})),
    graficoHistoria("Tu cumplimiento", `Últimos ${MESES_HISTORIA} meses`, columnasHistoria(todas))));
}

function inicioJefatura(c, u) {
  const todas = ejecucionesVisibles(), meta = APP.estado.meta;
  const {vencidas, revisar} = alertasDe(u);
  const mes = ejecucionesDelMes(0).filter(e => e.exigible), conteo = contarResultados(mes), total = totalDe(conteo);
  const pct = total ? conteo["A tiempo"] / total : null;
  const conAtraso = actividadesVisibles().filter(a => resumenActividad(a).situacion === "Con atraso");
  const nivelPropio = u.rol === "direccion" ? "Dirección" : "Líder";

  tituloPagina(c, `Hola, ${primerNombre(u)}`, `Así van los procesos${u.coordinacion ? ` de ${u.coordinacion}` : " de las coordinaciones"} hoy`);
  c.append(el("div", {class: "kpis"},
    kpi("A tiempo este mes", fmtPct(pct), pct == null ? null : pct >= meta ? `cumple la meta de ${fmtPct(meta, 0)}` : `meta ${fmtPct(meta, 0)}`, {clase: pct != null && pct >= meta ? "bien" : "mal", alClic: () => irAReportes({})}),
    kpi(`Escalado a ${u.rol === "direccion" ? "dirección" : "ti"}`, fmtNum(vencidas.length), "vencidas que llegaron a tu nivel", {clase: vencidas.length ? "mal" : "bien", alClic: () => irA("alertas")}),
    kpi("Actividades con atraso", fmtNum(conAtraso.length), `de ${fmtNum(actividadesVisibles().length)} en el listado`, {clase: conAtraso.length ? "alerta" : "bien",
      alClic: () => { APP.procesos.situacion = "Con atraso"; irA("procesos"); }}),
    kpi("Sin cumplir en total", fmtNum(todas.filter(e => e.estado === "Vencida" || (e.estado === "Por revisar" && e.atraso)).length), "incluye lo que aún está con el analista")));

  tarjetaPorRevisar(c, revisar);

  const porResponsable = agruparPor(mes, VALOR_DIMENSION.responsable).map(g => ({...g, nombre: g.clave})).sort((a, b) => a.pct - b.pct);
  const filaEscalada = ej => el("button", {class: "fila-lista", onclick: () => abrirTrazabilidad(ej.act.id)},
    chipNivel(ej.nivel), el("div", {class: "cuerpo"}, el("div", {class: "act-tit"}, `${ej.act.ramo} · ${ej.act.proceso}`),
      el("div", {class: "act-sub"}, `${ej.encargados.join(", ")} · vencía ${fmtFecha(ej.vence)}`)), el("b", {class: "nowrap"}, fmtDias(ej.atraso)));
  c.append(el("div", {class: "rejilla r2"},
    tarjeta(`Escalado a ${nivelPropio === "Dirección" ? "dirección" : "ti"}`, vencidas.length ? "Las de más atraso primero" : null,
      vencidas.length ? el("div", {class: "lista"}, vencidas.slice(0, 7).map(filaEscalada)) : vacio("Nada ha escalado a tu nivel."),
      {accion: vencidas.length > 7 ? el("button", {class: "boton texto", onclick: () => irA("alertas")}, `Ver las ${vencidas.length}`) : null}),
    tarjetaGrafico("Cumplimiento del mes por responsable", "Clic para ver su detalle en Reportes",
      barrasPct(porResponsable, {meta, alClic: r => irAReportes({responsable: r})}),
      {lectura: lecturaBarras(porResponsable, meta, {uno: "responsable", varios: "responsables"}), datos: datosGrafico("barras por responsable", "mes actual", meta, porResponsable)})));
  c.append(graficoHistoria("Tendencia", `% a tiempo de los últimos ${MESES_HISTORIA} meses`, columnasHistoria(todas), m => irAReportes({periodo: "6m", mes: m})));
}

/* con servidor, a la dirección: si el envío automático de correos tiene un problema (no salió hoy, errores o personas sin correo).
   Se pregunta al entrar y luego cada 10 minutos como máximo */
function avisoEnvio(u) {
  if (!CON_SERVIDOR || !puede(u, "usuarios")) return [];
  const f = APP.avisoEnvio ??= {};
  if (!f.cargando && (!f.hora || Date.now() - f.hora > 10 * 60 * 1000)) {
    f.cargando = true;
    pedir("GET", rutaEspacio("envios/aviso")).then(d => { f.texto = d.aviso; }).catch(() => {})
      .finally(() => { Object.assign(f, {cargando: false, hora: Date.now()}); if (APP.vista === "inicio" && f.texto) refrescar(); });
  }
  return f.texto ? [el("div", {class: "aviso-reasignacion mal", role: "alert"}, icono("alerta", 2, 18),
    el("div", {class: "cuerpo"}, el("b", {}, "Envío de correos: "), el("span", {}, f.texto)),
    el("button", {class: "boton chico", onclick: () => { APP.config.seccion = "envio"; irA("config"); }}, "Ver detalle"))] : [];
}

function vistaInicio(c) {
  const u = APP.usuario;
  (esAnalista(u) ? inicioAnalista : inicioJefatura)(c, u);
  c.querySelector(".titulo-pagina")?.after(...avisoEnvio(u), ...avisoTareasRecibidas());
}
