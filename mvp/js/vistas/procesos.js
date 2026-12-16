/* Procesos: el listado de actividades de cada ramo con su periodicidad, responsable y cómo va su cumplimiento. */
"use strict";

function filaActividad(a) {
  const r = resumenActividad(a), regla = reglaDe(APP.estado, a);
  const proxima = r.vencidas.length ? el("span", {class: "mal-texto"}, `Venció ${fmtFecha(r.vencidas[0].vence)}`)
    : regla.tipo === "diario" ? (r.proxima ? "Hoy" : fmtFecha(sumarDiasHabiles(APP.ahora, 1))) : r.proxima ? fmtFecha(r.proxima.vence) : "–";
  return el("tr", {class: "clic", onclick: () => abrirTrazabilidad(a.id)},
    el("td", {}, el("div", {class: "act-tit"}, a.proceso, criticidadDe(a) === "Alta" ? [" ", conAyuda(etiqueta("Crítica", "mal"), "Criticidad alta")] : null, chipsBanderas(a)), el("div", {class: "act-sub"}, a.actividad, filialDe(a) ? [" ", conAyuda(etiqueta(filialDe(a), "morado"), "Filial que hace el proceso")] : null,
      a.baja ? [" ", conAyuda(etiqueta("De baja", "gris"), `Dada de baja el ${fmtFecha(new Date(`${a.baja}T00:00`))}: ya no se exige`)] : null)),
    el("td", {"data-etiqueta": "Periodicidad"}, el("div", {}, PERIODICIDADES[regla.tipo]), regla.tipo === "diario" ? null : el("div", {class: "act-sub"}, describirRegla(regla)),
      a.fechaPorConfirmar ? conAyuda(etiqueta("Fecha por confirmar", "alerta"), "La fecha de entrega aún no la confirma el líder; mientras tanto se usa la del check list o fin de mes") : null),
    el("td", {"data-etiqueta": "Responsable"}, a.responsables.map(n => el("div", {class: "nowrap"}, n))),
    el("td", {class: "nowrap", "data-etiqueta": "Última ejecución"}, r.ultima ? fmtFecha(r.ultima.cumplimiento.fecha) : "–"),
    el("td", {class: "nowrap", "data-etiqueta": "Próximo vencimiento"}, proxima),
    el("td", {class: "col-tira", "data-etiqueta": "Últimas ejecuciones"}, tiraEjecuciones(r.propias, 12)),
    el("td", {class: "nowrap estado", "data-etiqueta": "Estado"}, chip(r.situacion), r.peorNivel > 0 ? chipNivel(NIVELES[r.peorNivel]) : null));
}

function vistaProcesos(c) {
  const f = APP.procesos, u = APP.usuario, todas = actividadesVisibles();
  const lista = filtrarActividades(f);
  const set = (k, v) => { f[k] = f[k] === v && k === "situacion" ? "" : v; if (k === "ramo") f.proceso = ""; refrescar(); };
  const n = s => todas.filter(a => resumenActividad(a).situacion === s).length;
  const escaladas = todas.filter(a => resumenActividad(a).peorNivel >= 1).length;

  tituloPagina(c, "Procesos", esAnalista(u) ? "Las actividades del check list que tienes a cargo, con su periodicidad y su historia"
    : `Listado de procesos${u.coordinacion ? ` de ${u.coordinacion}` : ""} con su periodicidad, responsable y cumplimiento`,
  [el("button", {class: "boton", onclick: () => exportarProcesos(lista)}, icono("bajar"), "Exportar listado"),
    puedeEditarActividades(u) ? el("button", {class: "boton primario", onclick: () => editarActividad(null)}, icono("nuevo"), "Nueva actividad") : null]);

  c.append(el("div", {class: "kpis"},
    kpi("Actividades", fmtNum(todas.length), `${new Set(todas.map(a => a.ramo)).size} ramos · ${new Set(todas.map(a => a.ramo + a.proceso)).size} procesos`, {alClic: () => set("situacion", "")}),
    kpi("Al día", fmtNum(n("Al día")), "sin ejecuciones vencidas", {clase: `bien${f.situacion === "Al día" ? " activo" : ""}`, alClic: () => set("situacion", "Al día")}),
    kpi("Por vencer", fmtNum(n("Por vencer")), "vencen hoy o en 2 días hábiles", {clase: `alerta${f.situacion === "Por vencer" ? " activo" : ""}`, alClic: () => set("situacion", "Por vencer")}),
    kpi("Con atraso", fmtNum(n("Con atraso")), `${plural(escaladas, "ya escaló", "ya escalaron")} al líder o la dirección`, {clase: `mal${f.situacion === "Con atraso" ? " activo" : ""}`, alClic: () => set("situacion", "Con atraso")})));

  const ramos = [...new Set(todas.map(a => a.ramo))].sort();
  c.append(el("div", {class: "filtros"},
    buscador(f.buscar, v => set("buscar", v)),
    u.coordinacion ? null : campo("Coordinación", selector(Object.keys(CATALOGO.lideres), f.coordinacion, v => set("coordinacion", v), "Todas")),
    campo("Filial", selector(opcionesFilial(todas), f.filial, v => set("filial", v), "Todas")),
    hayBanderas() ? campo("Bandera", selector(CATALOGO.banderas.map(b => b.nombre), f.bandera, v => set("bandera", v), "Todas")) : null,
    campo("Ramo", selector(ramos, f.ramo, v => set("ramo", v), "Todos")),
    campo("Proceso", selector(procesosDe(todas, f.ramo), f.proceso, v => set("proceso", v), "Todos")),
    campo("Periodicidad", selector(Object.entries(PERIODICIDADES), f.periodicidad, v => set("periodicidad", v), "Todas")),
    esAnalista(u) ? null : campo("Responsable", selector([...new Set(todas.flatMap(a => a.responsables))].sort(), f.responsable, v => set("responsable", v), "Todos")),
    campo("Estado", selector(SITUACIONES, f.situacion, v => set("situacion", v), "Todos")),
    Object.entries(f).some(([k, v]) => k !== "abiertos" && v) ? el("button", {class: "boton texto", onclick: () => { Object.assign(f, {buscar: "", coordinacion: "", filial: "", bandera: "", ramo: "", proceso: "", periodicidad: "", responsable: "", situacion: ""}); refrescar(); }}, "Limpiar") : null));

  if (!lista.length) { c.append(el("div", {class: "tarjeta"}, vacio("No hay actividades con esos filtros."))); return; }
  const filtrando = Object.entries(f).some(([k, v]) => k !== "abiertos" && v);
  for (const ramo of [...new Set(lista.map(a => a.ramo))].sort()) {
    const del = lista.filter(a => a.ramo === ramo), abierto = filtrando || f.abiertos[ramo] !== false;
    const atrasadas = del.filter(a => resumenActividad(a).situacion === "Con atraso").length;
    const exig = del.flatMap(a => resumenActividad(a).exigibles.filter(e => habilesEntre(e.vence, APP.ahora) <= 66));
    c.append(el("section", {class: "grupo"},
      el("button", {class: "grupo-enc", "aria-expanded": String(abierto), onclick: () => { f.abiertos[ramo] = !abierto; refrescar(); }},
        icono(abierto ? "abajo" : "derecha", 2, 16), el("b", {}, ramo), el("span", {class: "gris"}, plural(del.length, "actividad", "actividades")),
        el("span", {class: "espacio"}), atrasadas ? chip(`${atrasadas} con atraso`, "mal") : chip("Al día"),
        el("span", {class: "gris", title: "Ejecuciones a tiempo en los últimos 3 meses"}, `${fmtPct(contarResultados(exig)["A tiempo"] / (exig.length || NaN), 0)} a tiempo`)),
      abierto ? el("div", {class: "envoltura-tabla"}, el("table", {class: "tabla tabla-tarjetas"},
        el("thead", {}, el("tr", {}, ["Proceso y actividad", "Periodicidad", "Responsable", "Última ejecución", "Próximo vencimiento", "Últimas ejecuciones", "Estado"].map(t => el("th", {}, t)))),
        el("tbody", {}, del.map(filaActividad)))) : null));
  }
}

function exportarProcesos(lista) {
  descargarCsv("listado_procesos.csv", ["País", "Grupo empresarial", "Empresa", "Proyecto", "Filial que lo hace", "Coordinación", "Ramo", "Proceso", "Actividad", "Periodicidad", "Regla", "Ventana", "Fecha confirmada", "Criticidad", "Aseguradora", "Insumo", "Entregable", "Responsables", "Backup", "Riesgos", "Obligación de WTW",
    "Última ejecución", "Próximo vencimiento", "Estado", "% a tiempo 3 meses"],
  lista.map(a => {
    const r = resumenActividad(a), regla = reglaDe(APP.estado, a);
    return [...NIVELES_CONTEXTO.map(([k]) => CATALOGO.contexto?.[k] || ""), nombreFilial(a), a.coordinacion, a.ramo, a.proceso, a.actividad, PERIODICIDADES[regla.tipo], describirRegla(regla), describirVentana(regla), a.fechaPorConfirmar ? "No" : "Sí", criticidadDe(a), a.aseguradora || "", a.insumo, a.entregable, a.responsables.join(", "), backupDe(APP.estado, a), a.riesgos || "", a.obligacion || "",
      r.ultima ? iso(new Date(r.ultima.cumplimiento.fecha)) : "", r.proxima ? iso(r.proxima.vence) : "", r.situacion, r.pct == null ? "" : fmtPct(r.pct)];
  }));
}
