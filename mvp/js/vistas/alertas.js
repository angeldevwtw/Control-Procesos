/* Alertas: ejecuciones vencidas sin marcar, con el nivel al que escalaron y a quién se notificó. */
"use strict";

function siguientePaso(ej) {
  const fechas = fechasEscalamiento(APP.estado, ej);
  if (ej.nivel === "Analista") return `Escala al líder el ${fmtFecha(fechas["Líder"])}`;
  if (ej.nivel === "Líder") return `Escala a dirección el ${fmtFecha(fechas["Dirección"])}`;
  return `En dirección desde el ${fmtFecha(fechas["Dirección"])}`;
}

function filaAlerta(ej) {
  return el("tr", {class: "clic", onclick: () => abrirTrazabilidad(ej.act.id)},
    el("td", {}, chipNivel(ej.nivel)),
    el("td", {}, el("div", {class: "act-tit"}, `${ej.act.ramo} · ${ej.act.proceso}`), el("div", {class: "act-sub"}, ej.act.actividad)),
    el("td", {}, el("div", {class: "act-sub"}, ej.encargados.join(", ")), etiquetaReasignada(ej)),
    el("td", {class: "nowrap"}, fmtFecha(ej.vence)),
    el("td", {class: "nowrap"}, el("b", {class: ej.nivel === "Dirección" ? "mal-texto" : ""}, fmtDias(ej.atraso))),
    el("td", {}, el("div", {class: "act-sub"}, destinatarios(ej).join(" → ")), el("div", {class: "act-sub gris"}, siguientePaso(ej))),
    el("td", {}, el("div", {class: "acciones-fila"}, esAnalista(APP.usuario) ? null : botonCorreo(ej), botonMarcar(ej))));
}

function vistaAlertas(c) {
  const f = APP.alertas, u = APP.usuario, {vencidas, hoy, revisar} = alertasDe(u);
  const todasVencidas = ejecucionesVisibles().filter(e => e.estado === "Vencida");
  const porFiltros = vencidas.filter(e => pasaFiltros(e, f));
  const lista = porFiltros.filter(e => !f.nivel || e.nivel === f.nivel);
  const set = (k, v) => { f[k] = f[k] === v ? "" : v; refrescar(); };
  const {lider, direccion} = APP.estado.escalamiento;
  const minimo = NIVEL_ROL[u.rol];
  tituloPagina(c, "Alertas", {
    analista: "Lo que vence hoy y lo que ya venció a tu cargo",
    lider: `Lo que tu equipo no cumplió a tiempo y ya escaló a ti (más de ${fmtDias(lider)} de atraso)`,
    direccion: `Lo que lleva más de ${fmtDias(direccion)} de atraso en cualquier coordinación`,
  }[u.rol]);

  const reglas = ["Desde el día siguiente al vencimiento", `Después de ${fmtDias(lider)} de atraso`, `Después de ${fmtDias(direccion)} de atraso`];
  c.append(el("div", {class: "escalera"}, NIVELES.map((nivel, i) => {
    const propio = i >= minimo;
    return el("button", {class: `escalon ${CLASE_NIVEL[nivel]}${f.nivel === nivel ? " activo" : ""}${propio ? "" : " ajeno"}`, disabled: !propio, onclick: () => set("nivel", nivel)},
      el("div", {class: "escalon-tit"}, icono("escalar", 2.5, 14), nivel),
      el("div", {class: "escalon-n"}, fmtNum(todasVencidas.filter(e => e.nivel === nivel).length)),
      el("div", {class: "escalon-det"}, propio ? reglas[i] : `${reglas[i]} · aún no te llegan`));
  })));

  /* solo el líder y la dirección: el analista no envía correos sobre sus propias alertas porque el borrador se puede editar */
  if (!esAnalista(u) && todasVencidas.length) c.append(el("div", {class: "franja-escalar"},
    el("div", {}, el("b", {}, `Enviar ${u.rol === "lider" ? "a la dirección" : "a los líderes"}`), el("span", {class: "gris"}, ` · informe de ${plural(todasVencidas.length, "actividad vencida", "actividades vencidas")} ${u.coordinacion ? `de ${u.coordinacion}` : "de todas las coordinaciones"}, con el diseño del correo de alertas`)),
    el("button", {class: "boton primario", onclick: () => enviarACargosAltos(todasVencidas)}, icono("escalar", 2.5, 14), "Enviar a cargos altos")));

  if (revisar.length) c.append(tarjeta(`Por revisar · ${revisar.length}`, "Lo que tu equipo marcó: cuenta como cumplido el día que lo apruebes. Si vence sin aprobar, sigue escalando",
    el("div", {class: "caja"}, revisar.map(filaAgenda)), {clase: "sin-relleno"}));

  if (hoy.length) c.append(tarjeta("Vencen hoy", "Márcalas antes de que termine el día para que no queden vencidas",
    el("div", {class: "caja"}, hoy.map(filaAgenda)), {clase: "sin-relleno"}));

  const responsables = [...new Set(vencidas.flatMap(e => e.encargados))].sort();
  const filtrando = f.nivel || f.responsable || f.ramo || f.proceso || f.coordinacion || f.filial || f.bandera || f.buscar;
  if (vencidas.length) c.append(el("div", {class: "filtros-rapidos"},
    el("div", {class: "filtros"},
      buscador(f.buscar, v => { f.buscar = v; refrescar(); }),
      u.coordinacion ? null : campo("Coordinación", selector(Object.keys(CATALOGO.lideres), f.coordinacion, v => { f.coordinacion = v; refrescar(); }, "Todas")),
      campo("Filial", selector(opcionesFilial(vencidas.map(e => e.act)), f.filial, v => { f.filial = v; refrescar(); }, "Todas")),
      hayBanderas() ? campo("Bandera", selector(CATALOGO.banderas.map(b => b.nombre), f.bandera, v => { f.bandera = v; refrescar(); }, "Todas")) : null,
      campo("Ramo", selector([...new Set(vencidas.map(e => e.act.ramo))].sort(), f.ramo, v => { f.ramo = v; f.proceso = ""; refrescar(); }, "Todos")),
      campo("Proceso", selector(procesosDe(vencidas, f.ramo), f.proceso, v => { f.proceso = v; refrescar(); }, "Todos")),
      esAnalista(u) || responsables.length < 2 ? null : campo("Responsable", selector(responsables, f.responsable, v => { f.responsable = v; refrescar(); }, "Todos")),
      filtrando ? el("button", {class: "boton texto", onclick: () => { Object.assign(f, {nivel: "", responsable: "", ramo: "", proceso: "", coordinacion: "", filial: "", bandera: "", buscar: ""}); refrescar(); }}, "Limpiar") : null),
    filtroRapido("Nivel", [{valor: "", texto: "Todos", n: porFiltros.length},
      ...NIVELES.map(nv => ({valor: nv, n: porFiltros.filter(e => e.nivel === nv).length, tono: CLASE_NIVEL[nv]}))], f.nivel, v => { f.nivel = v; refrescar(); })));
  c.append(tarjeta(`Vencidas sin marcar${f.nivel ? ` · ${f.nivel}` : ""}`, "A quién le ha llegado cada alerta. Avisar prepara el correo en Outlook; en la versión con servidor saldrá solo el día que escala",
    lista.length ? el("div", {class: "envoltura-tabla"}, el("table", {class: "tabla"},
      el("thead", {}, el("tr", {}, ["Nivel", "Proceso y actividad", "Responsable", "Vencía", "Atraso", "Notificado a", ""].map(t => el("th", {}, t)))),
      el("tbody", {}, lista.map(filaAlerta)))) : vacio(vencidas.length ? "No hay alertas con esos filtros." : "Sin alertas: todo lo que venció está marcado."),
    {clase: "sin-relleno", accion: esAnalista(u) ? null : el("div", {class: "acciones"},
      lista.length ? el("button", {class: "boton chico", onclick: () => vistaPreviaCorreo(correoResumen(u, lista))}, icono("correo", 2, 14), "Resumen por correo") : null)}));
}
