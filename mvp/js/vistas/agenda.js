/* Agenda: primero el cumplimiento del mes (vencidas y cumplidas), luego la semana (hoy y los próximos 5 días hábiles) y el resto del mes. */
"use strict";

/* aviso de reasignación por ausencia: a quién pasó y por qué */
function etiquetaReasignada(ej) {
  const r = ej.reasignada;
  if (!r) return null;
  const por = r.aBackup ? "su backup" : backupDe(APP.estado, ej.act) ? "el líder (el backup también está ausente)" : "el líder (no tiene backup definido)";
  return conAyuda(etiqueta(`Pasa a ${r.a}`, "morado"), `${r.de.join(", ")}: ${r.motivo.toLowerCase()}. Esta ejecución queda a cargo de ${por}.`);
}

function filaAgenda(ej) {
  const hecha = Boolean(ej.cumplimiento), habilitada = puedeMarcar(APP.usuario, ej), critica = criticidadDe(ej.act) === "Alta";
  const revisa = puedeRevisar(APP.usuario, ej);
  return el("div", {class: `tarea${hecha ? " hecha" : ""}`, onclick: () => abrirTrazabilidad(ej.act.id)},
    el("button", {class: `check${hecha ? " hecho" : ej.porRevisar ? " revisar" : ""}`, disabled: !habilitada && !hecha && !revisa,
      "aria-label": hecha ? "Cumplida" : revisa ? "Revisar la marca" : "Marcar como cumplida",
      title: hecha ? `Cumplida ${fmtFechaHora(ej.cumplimiento.fecha)}; la marcó ${ej.cumplimiento.por}` : ej.porRevisar ? explicarEjecucion(ej)
        : habilitada ? "Marcar como cumplida" : "Aún no abre o no está a tu cargo",
      onclick: e => { e.stopPropagation(); if (revisa) revisarEjecucion(ej); else if (habilitada) marcarEjecucion(ej); }}, icono("check", 3, 14)),
    el("div", {class: "cuerpo"}, el("div", {class: "titulo"}, ej.act.actividad),
      el("div", {class: "meta"}, [`${ej.act.ramo} · ${ej.act.proceso}`, describirRegla(reglaDe(APP.estado, ej.act)),
        esAnalista(APP.usuario) ? null : ej.encargados.join(", ")].filter(Boolean).join(" · "))),
    el("div", {class: "lado"}, critica ? conAyuda(etiqueta("Crítica", "mal"), "Criticidad alta") : null, etiquetaReasignada(ej),
      ej.nivel && ej.nivel !== "Analista" && !hecha ? chipNivel(ej.nivel) : null,
      chip(ej.estado, undefined, explicarEjecucion(ej)), hecha ? chip(ej.resultado) : null,
      el("span", {class: "fecha"}, iso(ej.inicio) === iso(ej.vence) ? fmtFecha(ej.vence) : `${fmtFecha(ej.inicio)} – ${fmtFecha(ej.vence)}`)));
}

function seccionTareas(titulo, grupo, verTodas, tope = 120) {
  if (!grupo.length) return null;
  return el("section", {class: "seccion-tareas"}, el("div", {class: "tit"}, titulo, el("span", {class: "n"}, grupo.length)),
    el("div", {class: "caja"}, grupo.slice(0, tope).map(filaAgenda),
      grupo.length > tope ? el("div", {class: "mas"}, el("button", {class: "boton chico", onclick: verTodas}, `Ver las ${fmtNum(grupo.length)}`)) : null));
}

const bloqueAgenda = (titulo, nota, ...secciones) => secciones.some(Boolean)
  ? el("div", {class: "bloque-agenda"}, el("div", {class: "bloque-tit"}, el("h2", {}, titulo), nota ? el("span", {class: "gris"}, nota) : null), secciones) : null;

function vistaAgenda(c) {
  const f = APP.agenda, u = APP.usuario, todas = ejecucionesDelMes(f.mes);
  const sinEstado = todas.filter(e => pasaFiltros(e, f));
  const lista = sinEstado.filter(e => !f.estado || e.estado === f.estado);
  const mes = fmtMesLargo(iso(inicioMes(APP.ahora, f.mes)).slice(0, 7));
  const set = (k, v) => { f[k] = v; if (k === "ramo") f.proceso = ""; refrescar(); };
  const alternar = estado => set("estado", f.estado === estado ? "" : estado);
  tituloPagina(c, "Agenda", `${esAnalista(u) ? "Tus actividades" : "Actividades del equipo"} de ${mes}, generadas según la periodicidad de cada proceso`);
  c.append(...avisoTareasRecibidas());

  const limite = iso(sumarDiasHabiles(APP.ahora, 5));
  const de = estado => lista.filter(e => e.estado === estado);
  const vencidas = de("Vencida").sort((a, b) => a.vence - b.vence);
  const cumplidas = de("Cumplida").sort((a, b) => b.vence - a.vence);
  const hoy = de("Vence hoy");
  const proximas = de("Próxima a vencer").sort((a, b) => a.vence - b.vence);
  const semana = proximas.filter(e => iso(e.vence) <= limite), despues = proximas.filter(e => iso(e.vence) > limite);

  const exig = contarResultados(sinEstado), total = totalDe(exig);
  const n = estado => sinEstado.filter(e => e.estado === estado).length;
  c.append(el("div", {class: "kpis"},
    kpi("A tiempo en el mes", fmtPct(total ? exig["A tiempo"] / total : null), `${fmtNum(exig.Tarde)} cumplidas tarde`, {clase: `bien${f.estado === "Cumplida" ? " activo" : ""}`, alClic: () => alternar("Cumplida")}),
    kpi("Vencidas", fmtNum(n("Vencida")), "sin marcar", {clase: `mal${f.estado === "Vencida" ? " activo" : ""}`, alClic: () => alternar("Vencida")}),
    kpi("Para hoy", fmtNum(n("Vence hoy")), "último día para que quede a tiempo", {clase: `alerta${f.estado === "Vence hoy" ? " activo" : ""}`, alClic: () => alternar("Vence hoy")}),
    kpi("Próximos 5 días", fmtNum(sinEstado.filter(e => e.estado === "Próxima a vencer" && iso(e.vence) <= limite).length), `${fmtNum(n("Próxima a vencer"))} próximas a vencer en el mes`,
      {clase: `info${f.estado === "Próxima a vencer" ? " activo" : ""}`, alClic: () => alternar("Próxima a vencer")})));

  const filtrando = f.estado || f.ramo || f.proceso || f.responsable || f.buscar;
  c.append(el("div", {class: "filtros"},
    buscador(f.buscar, v => set("buscar", v)),
    campo("Mes", segmento([[-1, "Anterior"], [0, "Actual"], [1, "Siguiente"]], f.mes, v => set("mes", v))),
    campo("Ramo", selector([...new Set(todas.map(t => t.act.ramo))].sort(), f.ramo, v => set("ramo", v), "Todos")),
    campo("Proceso", selector(procesosDe(todas, f.ramo), f.proceso, v => set("proceso", v), "Todos")),
    esAnalista(u) ? null : campo("Responsable", selector([...new Set(todas.flatMap(t => [...t.act.responsables, ...t.encargados]))].sort(), f.responsable, v => set("responsable", v), "Todos")),
    filtrando ? el("button", {class: "boton texto", onclick: () => { Object.assign(f, {estado: "", ramo: "", proceso: "", responsable: "", buscar: ""}); refrescar(); }}, "Limpiar") : null));
  c.append(filtroRapido("Estado", [{valor: "", texto: "Todos", n: sinEstado.length},
    ...ESTADOS_EJECUCION.map(e => ({valor: e, n: n(e)}))], f.estado, v => set("estado", v)));

  const bloques = [
    bloqueAgenda("Cumplimiento del mes", total ? `${fmtPct(exig["A tiempo"] / total)} a tiempo · ${plural(exig["Sin cumplir"], "vencida", "vencidas")} sin cumplir` : null,
      seccionTareas("Vencidas", vencidas, () => set("estado", "Vencida")),
      seccionTareas("Cumplidas", cumplidas, () => set("estado", "Cumplida"), f.estado ? 120 : 12)),
    f.mes === 0 ? bloqueAgenda("Esta semana", "Hoy y los próximos 5 días hábiles",
      seccionTareas("Para hoy", hoy, () => set("estado", "Vence hoy")),
      seccionTareas("Próximos 5 días hábiles", semana, () => set("estado", "Próxima a vencer"))) : null,
    bloqueAgenda(f.mes === 0 ? "Más adelante en el mes" : "Por vencer en el mes", null,
      seccionTareas("Próximas a vencer", f.mes === 0 ? despues : proximas, () => set("estado", "Próxima a vencer"), f.estado ? 120 : 30)),
  ].filter(Boolean);
  if (bloques.length) c.append(...bloques);
  else c.append(el("div", {class: "tarjeta"}, vacio("No hay actividades con esos filtros.")));
}
