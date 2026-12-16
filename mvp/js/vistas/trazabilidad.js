/* Trazabilidad de una actividad: ficha, pendientes, historia de cada ejecución con su escalamiento, y el registro de cumplimiento. */
"use strict";

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

const liderHoy = act => liderDe(APP.estado, act.coordinacion, iso(APP.ahora)) || "la dirección";

function marcarEjecucion(ej) {
  const nota = el("textarea", {placeholder: "Describe qué hiciste: qué se entregó, a quién y cómo"});
  const tarde = habilesEntre(ej.vence, APP.ahora), directa = marcaAprobada(APP.usuario, ej);
  const devuelta = ej.devoluciones[ej.devoluciones.length - 1];
  modal("Marcar como cumplida", `${ej.act.ramo} · ${ej.act.proceso}`, el("div", {class: "formulario"},
    el("p", {class: "texto-modal"}, ej.act.actividad),
    el("dl", {class: "ficha"},
      el("dt", {}, "Vencía"), el("dd", {}, fmtFechaLarga(ej.vence)),
      el("dt", {}, "Entregable"), el("dd", {}, ej.act.entregable || "—")),
    devuelta ? el("div", {class: "aviso-linea alerta"}, icono("alerta", 2, 16), `${devuelta.por} la devolvió: ${devuelta.motivo}`) : null,
    directa ? (tarde > 0 ? el("div", {class: "aviso-linea alerta"}, icono("alerta", 2, 16), `Queda registrada como cumplida tarde (${fmtDias(tarde)} de atraso).`) : null)
      : el("div", {class: "aviso-linea info"}, icono("ayuda", 2, 16), `Queda por revisar: cuenta como cumplida cuando ${liderHoy(ej.act)} la apruebe${tarde > 0 ? ` (ya va ${fmtDias(tarde)} tarde)` : ""}.`),
    campo("Qué se hizo (obligatorio)", nota)), cerrar => [
    el("button", {class: "boton", onclick: cerrar}, "Cancelar"),
    el("button", {class: "boton primario", onclick: () => {
      if (!nota.value.trim()) { nota.classList.add("error"); nota.focus(); return aviso("Describe qué se hizo para marcarla"); }
      const aprobada = registrarCumplimiento(APP.estado, ej, APP.usuario, nota.value);
      guardar(); cerrar(); refrescar(); aviso(aprobada ? "Actividad marcada como cumplida" : `Marcada: queda por revisar de ${liderHoy(ej.act)}`);
    }}, icono("check", 2.5, 16), "Marcar cumplida")]);
  setTimeout(() => nota.focus(), 0);
}

/* doble check: la líder ve la marca y lo que se hizo, y la aprueba o la devuelve con el motivo */
function revisarEjecucion(ej) {
  const m = ej.porRevisar, nota = el("textarea", {placeholder: "Para devolverla, escribe qué falta. Al aprobar es opcional"});
  const tarde = habilesEntre(ej.vence, APP.ahora);
  const revisar = (aprobar, cerrar) => {
    if (!aprobar && !nota.value.trim()) { nota.classList.add("error"); nota.focus(); return aviso("Escribe por qué la devuelves"); }
    revisarCumplimiento(APP.estado, ej, APP.usuario, aprobar, nota.value);
    guardar(); cerrar(); refrescar(); aviso(aprobar ? "Aprobada: queda cumplida" : `Devuelta a ${m.por}`);
  };
  modal("Revisar marca", `${ej.act.ramo} · ${ej.act.proceso}`, el("div", {class: "formulario"},
    el("p", {class: "texto-modal"}, ej.act.actividad),
    el("dl", {class: "ficha"},
      el("dt", {}, "Marcada por"), el("dd", {}, `${m.por}, ${fmtFechaHora(new Date(m.fecha))}`),
      el("dt", {}, "Qué se hizo"), el("dd", {}, oracion(m.nota) || el("span", {class: "gris"}, "No lo describió")),
      el("dt", {}, "Entregable"), el("dd", {}, ej.act.entregable || "—"),
      el("dt", {}, "Vencía"), el("dd", {}, fmtFechaLarga(ej.vence))),
    el("div", {class: `aviso-linea ${tarde > 0 ? "alerta" : "info"}`}, icono(tarde > 0 ? "alerta" : "ayuda", 2, 16),
      tarde > 0 ? `Si la apruebas hoy queda tarde (${fmtDias(tarde)} de atraso).` : "Si la apruebas hoy queda a tiempo."),
    campo("Comentario", nota)), cerrar => [
    el("button", {class: "boton", onclick: cerrar}, "Cancelar"),
    el("button", {class: "boton", onclick: () => revisar(false, cerrar)}, icono("cerrar", 2, 14), "Devolver"),
    el("button", {class: "boton primario", onclick: () => revisar(true, cerrar)}, icono("check", 2.5, 14), "Aprobar")]);
  setTimeout(() => nota.focus(), 0);
}

/* el botón de cada fila: marcar, revisar (a quien le toca aprobar) o el aviso de que espera revisión */
function botonMarcar(ej, clase = "chico") {
  const parar = accion => e => { e.stopPropagation(); accion(ej); };
  if (puedeRevisar(APP.usuario, ej)) return el("button", {class: `boton primario ${clase}`, onclick: parar(revisarEjecucion)}, icono("check", 2.5, 14), "Revisar");
  if (ej.porRevisar) return conAyuda(etiqueta("Por revisar", "morado"), explicarEjecucion(ej));
  return puedeMarcar(APP.usuario, ej) ? el("button", {class: `boton ${clase}`, onclick: parar(marcarEjecucion)}, icono("check", 2.5, 14), "Marcar cumplida") : null;
}

/* línea de tiempo de una ejecución: abre, vence, escala y se cumple */
function hitosEjecucion(ej) {
  const hitos = [];
  if (iso(ej.inicio) !== iso(ej.vence)) hitos.push(["Abrió", ej.inicio, ""]);
  hitos.push(["Vencía", ej.vence, ""]);
  if (ej.nivel && ej.nivel !== "Analista") {
    const fechas = fechasEscalamiento(APP.estado, ej);
    hitos.push(["Escaló al líder", fechas["Líder"], "alerta"]);
    if (ej.nivel === "Dirección") hitos.push(["Escaló a dirección", fechas["Dirección"], "mal"]);
  }
  for (const aviso of APP.estado.avisos?.[ej.id] || []) hitos.push([aviso.para?.length ? `Correo a ${aviso.para.join(", ")} (por ${aviso.por})` : `Aviso por correo de ${aviso.por}`, new Date(aviso.fecha), "", true]);
  for (const d of ej.devoluciones) {
    hitos.push([`Marcada por ${d.marca.por}`, new Date(d.marca.fecha), "", true]);
    hitos.push([`Devuelta por ${d.por}`, new Date(d.fecha), "alerta", true]);
  }
  const marca = ej.cumplimiento || ej.porRevisar;
  if (marca) hitos.push([`Marcada por ${marca.por}`, new Date(marca.marcada || marca.fecha), ej.porRevisar ? "" : ej.atraso ? "alerta" : "bien", true]);
  if (ej.cumplimiento?.revision && ej.cumplimiento.revision.por !== ej.cumplimiento.por) hitos.push([`Aprobada por ${ej.cumplimiento.revision.por}`, new Date(ej.cumplimiento.fecha), ej.atraso ? "alerta" : "bien", true]);
  return el("div", {class: "hitos"}, hitos.map(([texto, fecha, clase, conHora]) => el("span", {class: `hito ${clase}`}, el("i"), `${texto} ${conHora ? fmtFechaHora(fecha) : fmtFecha(fecha)}`)));
}

const textoMargen = m => m < 0 ? `${fmtDias(-m)} antes del vencimiento` : m === 0 ? "El mismo día del vencimiento" : `${fmtDias(m)} después del vencimiento`;

/* detalle de una ejecución: qué se debía hacer, cómo se cumplió, hasta dónde escaló y cómo le fue al proceso ese mes */
function detalleEjecucion(ej, lista) {
  const a = ej.act, c = ej.cumplimiento, margen = margenCumplimiento(ej), u = umbrales(APP.estado, a);
  const plazo = habilesEntre(ej.inicio, ej.vence), recorrido = recorridoEscalamiento(APP.estado, ej);
  const delMes = contarResultados(lista.filter(e => e.mes === ej.mes)), totalMes = totalDe(delMes);
  const i = lista.indexOf(ej), anterior = lista[i + 1], siguiente = lista[i - 1];
  const ir = (otra, cerrar) => { cerrar(); detalleEjecucion(otra, lista); };
  const dato = (titulo, ...valor) => [el("dt", {}, titulo), el("dd", {}, ...valor)];

  modal(fmtFechaLarga(ej.vence), `${a.ramo} · ${a.proceso}`, el("div", {class: "detalle-ejecucion"},
    el("div", {class: "chips"}, ej.exigible ? chip(ej.resultado) : chip(ej.estado), ej.atraso ? el("span", {class: "gris"}, `${fmtDias(ej.atraso)} de atraso`) : null,
      ej.nivel && ej.nivel !== "Analista" ? chipNivel(ej.nivel) : null),
    el("p", {class: "texto-modal"}, a.actividad),

    el("h4", {}, "Qué se debía hacer"),
    el("dl", {class: "ficha"},
      dato("Periodicidad", describirRegla(reglaDe(APP.estado, a))),
      dato("Plazo", plazo > 0 ? `Abrió el ${fmtFecha(ej.inicio)} y vencía el ${fmtFecha(ej.vence)} (${fmtDias(plazo)} para hacerla)` : `Se debía hacer el ${fmtFecha(ej.vence)}`),
      dato("Insumo", a.insumo || "—"),
      dato("Entregable", a.entregable || "—"),
      dato("Responsables", a.responsables.join(", ")),
      ej.reasignada ? dato("A cargo", `${ej.reasignada.a} (${ej.reasignada.de.join(", ")}: ${ej.reasignada.motivo.toLowerCase()})`) : null,
      dato("Líder", CATALOGO.lideres[a.coordinacion])),

    el("h4", {}, "Cómo se cumplió"),
    c || ej.porRevisar ? el("dl", {class: "ficha"},
      dato("Marcada por", `${(c || ej.porRevisar).por}, ${fmtFechaHora(new Date(c ? c.marcada : ej.porRevisar.fecha))}`),
      dato("Qué se hizo", oracion((c || ej.porRevisar).nota) || el("span", {class: "gris"}, "No lo describió")),
      c ? dato("Aprobada", `${c.revision?.por && c.revision.por !== c.por ? `${c.revision.por}, ` : ""}${fmtFechaHora(new Date(c.fecha))}`)
        : dato("Aprobación", el("span", {class: ej.atraso ? "mal-texto" : ""}, `Pendiente de ${liderHoy(a)}${ej.atraso ? `: ya lleva ${fmtDias(ej.atraso)} de atraso` : ""}`)),
      c?.revision?.nota ? dato("Comentario de la líder", oracion(c.revision.nota)) : null,
      c ? dato("Oportunidad", el("span", {class: margen > 0 ? "mal-texto" : ""}, textoMargen(margen))) : null)
      : el("p", {class: "texto-modal"}, ej.exigible ? `Sin marcar: lleva ${fmtDias(ej.atraso)} de atraso.` : "Todavía no vence."),
    ej.devoluciones.length ? [el("h4", {}, "Devoluciones"), el("ul", {class: "lista-simple"}, ej.devoluciones.map(d =>
      el("li", {}, el("b", {}, `${d.por}, ${fmtFechaHora(new Date(d.fecha))}: `), d.motivo, el("span", {class: "gris"}, ` (había marcado ${d.marca.por} el ${fmtFecha(new Date(d.marca.fecha))})`))))] : null,

    el("h4", {}, "Escalamiento"),
    el("ol", {class: "recorrido"}, recorrido.map(p => el("li", {class: p.alcanzado ? `alcanzado ${CLASE_NIVEL[p.nivel]}` : ""},
      el("b", {}, p.nivel), el("span", {}, p.alcanzado ? `Le llegó el ${fmtFecha(p.fecha)}` : ej.exigible ? "No le llegó" : `Le llegaría el ${fmtFecha(p.fecha)}`)))),
    el("p", {class: "gris nota-detalle"}, ej.atraso ? `Regla: al líder después de ${fmtDias(u.lider)} de atraso y a la dirección después de ${fmtDias(u.direccion)}.`
      : `No escaló: ${c ? "se aprobó a tiempo" : "aún está en plazo"}. Al líder le llegaría después de ${fmtDias(u.lider)} de atraso y a la dirección después de ${fmtDias(u.direccion)}.`),

    el("h4", {}, "Línea de tiempo"),
    hitosEjecucion(ej),

    totalMes ? [el("h4", {}, `El proceso en ${fmtMesLargo(ej.mes)}`),
      el("div", {class: "mini-kpis"},
        el("div", {}, el("b", {}, fmtPct(pctATiempo(delMes), 0)), el("span", {}, `a tiempo · ${plural(totalMes, "ejecución", "ejecuciones")}`)),
        el("div", {}, el("b", {}, fmtNum(delMes.Tarde)), el("span", {}, "cumplidas tarde")),
        el("div", {}, el("b", {class: delMes["Sin cumplir"] ? "mal-texto" : ""}, fmtNum(delMes["Sin cumplir"])), el("span", {}, "sin cumplir")))] : null),
    cerrar => [
      el("button", {class: "boton", disabled: !anterior, title: anterior ? fmtFechaLarga(anterior.vence) : null, onclick: () => ir(anterior, cerrar)}, el("span", {class: "girar"}, icono("derecha", 2, 14)), "Anterior"),
      el("button", {class: "boton", disabled: !siguiente, title: siguiente ? fmtFechaLarga(siguiente.vence) : null, onclick: () => ir(siguiente, cerrar)}, "Siguiente", icono("derecha", 2, 14)),
      el("span", {class: "espacio"}),
      puedeRevisar(APP.usuario, ej) ? el("button", {class: "boton primario", onclick: () => { cerrar(); revisarEjecucion(ej); }}, icono("check", 2.5, 14), "Revisar")
        : puedeMarcar(APP.usuario, ej) ? el("button", {class: "boton primario", onclick: () => { cerrar(); marcarEjecucion(ej); }}, icono("check", 2.5, 14), "Marcar cumplida") : null,
      el("button", {class: "boton", onclick: cerrar}, "Cerrar")]);
}

/* color de la franja al pasar el mouse: el mismo de cada resultado */
const TONO_RESULTADO = {"A tiempo": " tono-bien", "Tarde": " tono-alerta", "Sin cumplir": " tono-mal"};

function filaHistoria(ej) {
  return el("li", {class: `historia-item clicable${TONO_RESULTADO[ej.resultado] || ""}${ej.id === verHistoria.foco ? " foco" : ""}`, "data-id": ej.id, title: "Ver el detalle de esta ejecución",
    onclick: () => detalleEjecucion(ej, historiaActual)},
    el("div", {class: "historia-enc"}, el("b", {}, fmtFechaLarga(ej.vence)),
      ej.exigible ? chip(ej.resultado) : chip(ej.estado), ej.atraso ? el("span", {class: "gris"}, `${fmtDias(ej.atraso)} de atraso`) : null,
      ej.nivel && ej.nivel !== "Analista" ? chipNivel(ej.nivel) : null, etiquetaReasignada(ej), el("span", {class: "espacio"}),
      el("span", {class: "ver-detalle"}, "Ver detalle", icono("derecha", 2, 13)), ej.estado === "Vencida" && !esAnalista(APP.usuario) ? botonCorreo(ej) : null, botonMarcar(ej)),
    hitosEjecucion(ej),
    ej.cumplimiento?.nota ? el("div", {class: "evidencia"}, `Qué se hizo: ${oracion(ej.cumplimiento.nota)}`) : null);
}

function ajustesActividad(a) {
  const u = umbrales(APP.estado, a);
  const cambiar = (clave, valor) => {
    ajustarEscalamientoActividad(APP.estado, a, clave, valor);
    guardar(); refrescar(); aviso("Escalamiento de la actividad actualizado");
  };
  const definir = (clave, valor, texto) => { definirDatoActividad(APP.estado, a, clave, valor); guardar(); refrescar(); aviso(texto); };
  const companeros = [...new Set([...APP.usuarios.filter(x => x.rol === "analista" && x.coordinacion === a.coordinacion && !a.responsables.includes(x.nombre)).map(x => x.nombre),
    a.backup].filter(Boolean))];
  const dias = [0, 1, 2, 3, 4, 5, 7, 10].map(n => [n, n ? `${n} día${n > 1 ? "s" : ""} hábil${n > 1 ? "es" : ""}` : "El mismo día"]);
  return el("section", {class: "panel-seccion"}, el("h3", {}, "Ajustes de la actividad"),
    el("div", {class: "rejilla-campos"},
      campo("Escala al líder después de", selector(dias, u.lider, v => cambiar("lider", v))),
      campo("Escala a la dirección después de", selector(dias.filter(([n]) => n > u.lider), u.direccion, v => cambiar("direccion", v))),
      campo("Backup", selector(companeros, backupDe(APP.estado, a), v => definir("backup", v, "Backup guardado"), "Por definir")),
      campo("Filial que lo hace", selector(CATALOGO.filiales || [], filialDe(a), v => definir("filial", v, "Filial guardada"), "Por definir")),
      campo("Criticidad", selector(CRITICIDADES, criticidadDe(a), v => definir("criticidad", v, "Criticidad guardada"), "Por definir")),
      a.regla.tipo === "anual" ? campo("Mes en que se ejecuta", selector(MESES.map((m, i) => [i, m]), APP.estado.ajustes[a.id]?.mesAnual ?? "", v => {
        definirMesAnual(APP.estado, a, v); guardar(); refrescar(); aviso("Mes de ejecución guardado");
      }, "Por definir")) : null));
}

/* cuántas ejecuciones pasadas se muestran y cuál se resalta; se reinicia al cambiar de actividad */
let verHistoria = {id: null, tope: 0, foco: null, resultado: "", por: ""};
let historiaActual = [], pasadasTodas = [];

/* si la ejecución elegida no pasa los filtros, se quitan para poder mostrarla */
function irAEjecucion(a, ej) {
  const visible = historiaActual.includes(ej);
  if (!visible) Object.assign(verHistoria, {resultado: "", por: ""});
  const posicion = (visible ? historiaActual : pasadasTodas).indexOf(ej);
  Object.assign(verHistoria, {id: a.id, tope: Math.max(verHistoria.tope, posicion + 1), foco: ej.id});
  abrirTrazabilidad(a.id);
  setTimeout(() => document.querySelector(".historia-item.foco")?.scrollIntoView({block: "center", behavior: "smooth"}), 0);
}

/* elegir una fecha: la ejecución que vencía ese día o, si no hubo, la anterior más cercana */
function buscarPorFecha(a, pasadas, valor) {
  if (!valor) return;
  const ej = pasadas.find(e => iso(e.vence) <= valor);
  if (!ej) return aviso("No hay ejecuciones en esa fecha ni antes");
  if (iso(ej.vence) !== valor) aviso(`Ese día no tocaba; se muestra la del ${fmtFecha(ej.vence)}`);
  irAEjecucion(a, ej);
}

function abrirTrazabilidad(id, recordar = true) {
  const a = CATALOGO.actividades.find(x => x.id === id);
  if (!a) return;
  if (recordar) APP.actSel = id;
  const r = resumenActividad(a), regla = reglaDe(APP.estado, a), u = umbrales(APP.estado, a);
  const recientes = r.exigibles.filter(e => habilesEntre(e.vence, APP.ahora) <= 66), conteo = contarResultados(recientes);
  const pendientes = r.propias.filter(e => !e.cumplimiento && iso(e.inicio) <= iso(APP.ahora)).sort((x, y) => x.vence - y.vence);
  const historia = r.propias.filter(e => e.exigible || e.cumplimiento).sort((x, y) => y.vence - x.vence);
  if (verHistoria.id !== id) verHistoria = {id, tope: regla.tipo === "diario" ? 25 : 12, foco: null, resultado: "", por: ""};
  const sinPendientes = historia.filter(e => !pendientes.includes(e)), tope = verHistoria.tope;
  const {resultado, por} = verHistoria;
  const pasadas = sinPendientes.filter(e => (!resultado || e.resultado === resultado) && (!por || e.cumplimiento?.por === por));
  const marcaron = [...new Set(sinPendientes.map(e => e.cumplimiento?.por).filter(Boolean))].sort();
  const filtrar = (clave, valor) => { verHistoria[clave] = valor; verHistoria.foco = null; abrirTrazabilidad(id); };
  historiaActual = [...pendientes, ...pasadas].sort((x, y) => y.vence - x.vence);
  const ultimaEvidencia = r.propias.filter(e => e.cumplimiento?.nota).sort((x, y) => new Date(y.cumplimiento.fecha) - new Date(x.cumplimiento.fecha))[0];
  pasadasTodas = sinPendientes;
  const verMas = () => { verHistoria.tope += 25; abrirTrazabilidad(id); };

  panelLateral(el("div", {class: "panel-contenido"},
    el("div", {class: "panel-enc"},
      el("div", {class: "sobre"}, [a.ramo, a.coordinacion, filialDe(a)].filter(Boolean).join(" · ")),
      el("h2", {}, a.proceso), el("p", {}, a.actividad),
      el("div", {class: "chips"}, chip(r.situacion), etiqueta(PERIODICIDADES[regla.tipo], "morado"), r.peorNivel > 0 ? chipNivel(NIVELES[r.peorNivel]) : null,
        a.baja ? etiqueta(`De baja desde el ${fmtFecha(new Date(`${a.baja}T00:00`))}`, "gris") : null, chipsBanderas(a)),
      puedeEditarActividad(APP.usuario, a) ? el("div", {class: "acciones-panel"},
        el("button", {class: "boton chico", onclick: () => editarActividad(a)}, icono("config", 2, 14), "Editar actividad"),
        el("button", {class: "boton chico texto", onclick: () => darDeBajaActividad(a)}, a.baja ? "Reactivar" : "Dar de baja")) : null),
    el("div", {class: "mini-kpis"},
      el("div", {}, el("b", {}, fmtPct(r.pct, 0)), el("span", {}, "a tiempo · 3 meses")),
      el("div", {}, el("b", {}, fmtNum(conteo.Tarde)), el("span", {}, "cumplidas tarde")),
      el("div", {}, el("b", {class: conteo["Sin cumplir"] ? "mal-texto" : ""}, fmtNum(conteo["Sin cumplir"])), el("span", {}, "sin cumplir"))),
    el("section", {class: "panel-seccion"}, el("h3", {}, "Ficha del proceso"),
      el("dl", {class: "ficha"},
        el("dt", {}, "Objetivo"), el("dd", {}, objetivoDe(a) || porDefinir("lo define el líder del proceso"),
          CON_SERVIDOR && puedeEditarActividad(APP.usuario, a) ? [" ", el("button", {class: "enlace", onclick: () => editarObjetivo(a)}, objetivoDe(a) ? "Cambiar" : "Escribirlo")] : null),
        el("dt", {}, "Filial"), el("dd", {}, filialDe(a) || porDefinir("qué filial hace el proceso")),
        a.aseguradora ? [el("dt", {}, "Aseguradora"), el("dd", {}, a.aseguradora)] : null,
        el("dt", {}, "Fecha de entrega"), el("dd", {}, describirRegla(regla), a.fechaPorConfirmar ? [" ", etiqueta("Por confirmar", "alerta")] : null,
          a.periodicidad && !APP.estado.cambiosActividad?.[a.id] ? el("div", {class: "gris"}, `En el check list: “${a.periodicidad}”`) : null, a.comentarioFecha ? el("div", {class: "gris"}, a.comentarioFecha) : null),
        el("dt", {}, "Ventana"), el("dd", {}, describirVentana(regla)),
        el("dt", {}, "Criticidad"), el("dd", {}, criticidadDe(a) ? chip(criticidadDe(a)) : porDefinir()),
        el("dt", {}, "Entradas"), el("dd", {}, a.insumo || "—"),
        el("dt", {}, "Salidas"), el("dd", {}, a.entregable || "—"),
        a.observaciones ? [el("dt", {}, "Observaciones"), el("dd", {}, a.observaciones)] : null,
        el("dt", {}, "Lo último que se hizo"), el("dd", {}, ultimaEvidencia ? [
          el("button", {class: "enlace", title: "Ver el detalle de esa ejecución", onclick: () => detalleEjecucion(ultimaEvidencia, historia)}, oracion(ultimaEvidencia.cumplimiento.nota)),
          el("span", {class: "gris"}, ` · ${ultimaEvidencia.cumplimiento.por}, ${fmtFecha(ultimaEvidencia.cumplimiento.fecha)}`)] : el("span", {class: "gris"}, "Ninguna ejecución tiene descripción todavía")),
        el("dt", {}, "Responsable"), el("dd", {}, a.responsables.join(", ")),
        el("dt", {}, "Backup"), el("dd", {}, backupDe(APP.estado, a) || porDefinir("sin backup, en ausencias pasa al líder")),
        el("dt", {}, "Líder"), el("dd", {}, CATALOGO.lideres[a.coordinacion]),
        el("dt", {}, "Escalamiento"), el("dd", {}, `Al líder después de ${fmtDias(u.lider)} de atraso; a la dirección después de ${fmtDias(u.direccion)}`))),
    a.riesgos || a.factores ? el("section", {class: "panel-seccion"}, el("h3", {}, "Si no se hace"),
      el("dl", {class: "ficha"},
        a.riesgos ? [el("dt", {}, "Riesgos"), el("dd", {}, listaNumerada(a.riesgos))] : null,
        a.obligacion ? [el("dt", {}, "Obligación de WTW"), el("dd", {}, a.obligacion)] : null,
        a.factores ? [el("dt", {}, "Qué puede impedirla"), el("dd", {}, a.factores)] : null)) : null,
    pendientes.length ? el("section", {class: "panel-seccion"}, el("h3", {}, "Pendientes"), el("ul", {class: "historia"}, pendientes.slice(0, 10).map(filaHistoria))) : null,
    el("section", {class: "panel-seccion"}, el("h3", {}, "Trazabilidad", el("span", {class: "gris"}, ` · ${plural(historia.length, "ejecución", "ejecuciones")} en ${MESES_HISTORIA} meses`)),
      el("div", {class: "tira-grande"}, tiraEjecuciones(r.propias, 40, ej => irAEjecucion(a, ej))),
      el("div", {class: "filtros-rapidos"},
        filtroRapido("Resultado", [{valor: "", texto: "Todas", n: sinPendientes.length},
          ...RESULTADOS.map(r => ({valor: r, n: sinPendientes.filter(e => e.resultado === r).length}))], resultado, v => filtrar("resultado", v)),
        marcaron.length > 1 ? filtroRapido("Marcada por", marcaron.map(p => ({valor: p, n: sinPendientes.filter(e => e.cumplimiento?.por === p).length, tono: ""})), por, v => filtrar("por", v)) : null),
      pasadas.length ? el("label", {class: "buscar-fecha"}, "Ir a una fecha",
        entradaFecha("", v => buscarPorFecha(a, pasadas, v), {min: iso(pasadas[pasadas.length - 1].vence), max: iso(pasadas[0].vence)})) : null,
      historia.length && !pasadas.length ? vacio("Ninguna ejecución con ese filtro.") : null,
      pasadas.length ? [el("ul", {class: "historia"}, pasadas.slice(0, tope).map(filaHistoria)),
        pasadas.length > tope ? el("button", {class: "boton chico ver-mas", onclick: verMas}, `Ver anteriores (${fmtNum(pasadas.length - tope)} más)`) : null]
        : vacio(regla.tipo === "evento" ? "Se ejecuta por evento: no tiene fechas programadas." : regla.tipo === "anual" ? "Falta definir el mes en que se ejecuta." : "Sin ejecuciones todavía.")),
    puede(APP.usuario, "configurar") ? ajustesActividad(a) : null,
    seccionCambios(a)), () => { APP.actSel = null; });
}
