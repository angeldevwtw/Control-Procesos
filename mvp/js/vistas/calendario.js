/* Calendario: el mes con puntos por estado en cada día (festivos y ausencias incluidos), la matriz semanal de actividades
   y el registro de ausencias que reasigna lo que vence al backup o al líder. */
"use strict";

const DIAS_SEMANA = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

const sinHora = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const masDias = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const lunesDe = d => masDias(sinHora(d), -((d.getDay() + 6) % 7));

/* ejecuciones filtradas agrupadas por día de vencimiento */
function porDia(lista) {
  const m = new Map();
  for (const e of lista) (m.get(iso(e.vence)) || m.set(iso(e.vence), []).get(iso(e.vence))).push(e);
  return m;
}

/* las diarias solo se generan hasta hoy; en los días hábiles que vienen se muestran como programadas */
function diariasFuturas(f, dia) {
  if (dia <= iso(APP.ahora) || !esHabil(new Date(`${dia}T00:00`))) return [];
  return actividadesVisibles().filter(a => reglaDe(APP.estado, a).tipo === "diario" && (!f.ramo || a.ramo === f.ramo) && (!f.proceso || a.proceso === f.proceso)
    && (!f.responsable || a.responsables.includes(f.responsable)) && coincideTexto(a, f.buscar));
}

/* ausencias que ve el usuario: las de su coordinación (la dirección, todas) */
const ausenciasVisibles = () => (APP.estado.ausencias || []).filter(a => !APP.usuario.coordinacion || coordinacionDe(a.persona) === APP.usuario.coordinacion);
/* solo en días hábiles: el fin de semana y los festivos nadie tiene tareas */
const ausentesEl = dia => esHabil(new Date(`${dia}T00:00`)) ? ausenciasVisibles().filter(a => a.desde <= dia && dia <= a.hasta) : [];

const puntoEstado = (estado, n) => el("span", {class: `cal-punto ${CLASE_ESTADO[estado]}`, title: `${fmtNum(n)} ${estado.toLowerCase()}`}, el("i"), fmtNum(n));

function celdaMes(dia, enMes, ejs, f) {
  const fecha = new Date(`${dia}T00:00`), festivo = FESTIVOS.get(dia), ausentes = ausentesEl(dia), diarias = diariasFuturas(f, dia);
  const clases = ["cal-dia", enMes ? "" : "fuera", fecha.getDay() % 6 === 0 ? "finde" : "", festivo ? "festivo" : "", dia === iso(APP.ahora) ? "hoy" : "", dia === f.dia ? "elegido" : ""];
  return el("button", {class: clases.filter(Boolean).join(" "), "aria-pressed": String(dia === f.dia), onclick: () => { f.dia = dia; refrescar(); }},
    el("span", {class: "cal-num"}, fecha.getDate()),
    festivo ? el("span", {class: "cal-festivo"}, festivo) : null,
    ausentes.length ? el("span", {class: "cal-ausencias"}, ausentes.map(a => el("span", {class: "cal-ausente", title: `${a.persona} · ${a.tipo}`}, iniciales(a.persona)))) : null,
    el("span", {class: "cal-puntos"}, ESTADOS_EJECUCION.map(estado => {
      const n = ejs.filter(e => e.estado === estado).length;
      return n ? puntoEstado(estado, n) : null;
    }), diarias.length ? el("span", {class: "cal-punto diarias", title: `${fmtNum(diarias.length)} diarias programadas`}, el("i"), fmtNum(diarias.length)) : null));
}

function leyendaCalendario() {
  return el("div", {class: "cal-leyenda"}, ESTADOS_EJECUCION.map(e => el("span", {class: `cal-punto ${CLASE_ESTADO[e]}`}, el("i"), e)),
    el("span", {class: "cal-punto diarias"}, el("i"), "Diarias programadas"), el("span", {class: "cal-ausente"}, "AB"), el("span", {class: "gris"}, "ausente"));
}

/* lo del día elegido: festivo, ausencias, ejecuciones por estado y diarias por venir */
function detalleDia(dia, ejs, f) {
  const festivo = FESTIVOS.get(dia), ausentes = ausentesEl(dia), diarias = diariasFuturas(f, dia);
  const grupos = ESTADOS_EJECUCION.map(estado => [estado, ejs.filter(e => e.estado === estado)]).filter(([, g]) => g.length);
  return tarjeta(fmtFechaLarga(new Date(`${dia}T00:00`)), festivo ? `Festivo: ${festivo}` : ejs.length ? plural(ejs.length, "ejecución vence este día", "ejecuciones vencen este día") : null,
    el("div", {class: "cal-detalle"},
      ausentes.map(a => el("div", {class: "aviso-linea"}, icono("usuarios", 2, 15), `${a.persona}: ${a.tipo.toLowerCase()} hasta el ${fmtFecha(new Date(`${a.hasta}T00:00`))}`)),
      grupos.map(([estado, g]) => el("section", {class: "seccion-tareas"}, el("div", {class: "tit"}, chip(estado), el("span", {class: "n"}, g.length)),
        el("div", {class: "caja"}, g.map(filaAgenda)))),
      diarias.length ? el("section", {class: "seccion-tareas"}, el("div", {class: "tit"}, "Diarias programadas", el("span", {class: "n"}, diarias.length)),
        el("div", {class: "caja"}, diarias.map(a => el("div", {class: "tarea", onclick: () => abrirTrazabilidad(a.id)},
          el("div", {class: "cuerpo"}, el("div", {class: "titulo"}, a.actividad), el("div", {class: "meta"}, `${a.ramo} · ${a.proceso} · ${a.responsables.join(", ")}`)))))) : null,
      !grupos.length && !diarias.length ? vacio(festivo || new Date(`${dia}T00:00`).getDay() % 6 === 0 ? "Día no hábil." : "Nada vence este día con esos filtros.") : null),
    {clase: "sin-relleno cal-lado"});
}

function vistaMes(c, f, lista) {
  const primero = inicioMes(APP.ahora, f.mes), ultimo = inicioMes(APP.ahora, f.mes + 1);
  const desde = lunesDe(primero), dias = [];
  for (let d = desde; d < ultimo || d.getDay() !== 1; d = masDias(d, 1)) dias.push(d);
  const mapa = porDia(lista), mesIso = iso(primero).slice(0, 7);
  if (!f.dia || f.dia.slice(0, 7) !== mesIso) f.dia = iso(APP.ahora).slice(0, 7) === mesIso ? iso(APP.ahora) : iso(primero);

  const minimo = 1 - MESES_HISTORIA;
  const navegar = el("div", {class: "cal-nav"},
    el("button", {class: "icono-boton", "aria-label": "Mes anterior", disabled: f.mes <= minimo, onclick: () => { f.mes--; f.dia = null; refrescar(); }}, el("span", {class: "girar"}, icono("derecha", 2, 16))),
    el("b", {}, oracion(fmtMesLargo(mesIso))),
    el("button", {class: "icono-boton", "aria-label": "Mes siguiente", disabled: f.mes >= 1, onclick: () => { f.mes++; f.dia = null; refrescar(); }}, icono("derecha", 2, 16)),
    f.mes ? el("button", {class: "boton texto", onclick: () => { f.mes = 0; f.dia = null; refrescar(); }}, "Hoy") : null);

  c.append(el("div", {class: "rejilla r-2-1"},
    tarjeta("Mes", "Elige un día para ver sus actividades", el("div", {},
      el("div", {class: "cal-mes"}, DIAS_SEMANA.map(d => el("div", {class: "cal-cab"}, d)),
        dias.map(d => celdaMes(iso(d), iso(d).slice(0, 7) === mesIso, mapa.get(iso(d)) || [], f))),
      leyendaCalendario()), {accion: navegar}),
    detalleDia(f.dia, mapa.get(f.dia) || [], f)));
}

/* matriz semanal: actividades en filas y los días hábiles de la semana en columnas */
function vistaSemana(c, f, lista) {
  const lunes = masDias(lunesDe(APP.ahora), 7 * f.semana), dias = [0, 1, 2, 3, 4].map(n => iso(masDias(lunes, n)));
  const mapa = porDia(lista.filter(e => dias.includes(iso(e.vence))));
  const filas = new Map();
  for (const e of [...mapa.values()].flat()) (filas.get(e.act.id) || filas.set(e.act.id, {act: e.act, ejs: {}}).get(e.act.id)).ejs[iso(e.vence)] = e;
  for (const dia of dias) for (const a of diariasFuturas(f, dia)) filas.get(a.id) || filas.set(a.id, {act: a, ejs: {}});
  const orden = [...filas.values()].sort((x, y) => x.act.ramo.localeCompare(y.act.ramo) || x.act.proceso.localeCompare(y.act.proceso) || x.act.id.localeCompare(y.act.id));

  const celda = (fila, dia) => {
    const e = fila.ejs[dia], festivo = FESTIVOS.has(dia);
    if (e) return el("td", {class: `centro${festivo ? " festivo" : ""}`}, conAyuda(el("button", {class: `celda-ej ${CLASE_ESTADO[e.estado]}`, "aria-label": `${e.estado} · ${fmtFecha(e.vence)}`,
      onclick: ev => { ev.stopPropagation(); detalleEjecucion(e, [...resumenActividad(e.act).propias].sort((x, y) => y.vence - x.vence)); }},
      e.cumplimiento ? icono("check", 3, 12) : null), `${e.estado}${e.cumplimiento ? ` · ${e.resultado}` : ""}. ${explicarEjecucion(e)}`));
    const programada = !festivo && reglaDe(APP.estado, fila.act).tipo === "diario" && dia > iso(APP.ahora);
    return el("td", {class: `centro${festivo ? " festivo" : ""}`}, programada ? el("span", {class: "celda-ej diaria", title: "Diaria programada"}) : null);
  };
  const ausentes = dias.map(ausentesEl);

  const navegar = el("div", {class: "cal-nav"},
    el("button", {class: "icono-boton", "aria-label": "Semana anterior", onclick: () => { f.semana--; refrescar(); }}, el("span", {class: "girar"}, icono("derecha", 2, 16))),
    el("b", {}, `${fmtFecha(lunes)} – ${fmtFecha(masDias(lunes, 4))}`),
    el("button", {class: "icono-boton", "aria-label": "Semana siguiente", disabled: f.semana >= 4, onclick: () => { f.semana++; refrescar(); }}, icono("derecha", 2, 16)),
    f.semana ? el("button", {class: "boton texto", onclick: () => { f.semana = 0; refrescar(); }}, "Esta semana") : null);

  c.append(tarjeta("Matriz semanal", `${plural(orden.length, "actividad", "actividades")} con algo que vence esta semana · clic en un punto para ver la ejecución`,
    orden.length || ausentes.some(a => a.length) ? el("div", {class: "envoltura-tabla"}, el("table", {class: "tabla matriz-semana"},
      el("thead", {}, el("tr", {}, el("th", {}, "Proceso y actividad"), esAnalista(APP.usuario) ? null : el("th", {}, "Responsable"),
        dias.map(dia => el("th", {class: `centro${FESTIVOS.has(dia) ? " festivo" : ""}${dia === iso(APP.ahora) ? " hoy" : ""}`, title: FESTIVOS.get(dia) || null},
          fmtFechaLarga(new Date(`${dia}T00:00`)), FESTIVOS.has(dia) ? el("div", {class: "cal-festivo"}, "Festivo") : null)))),
      el("tbody", {},
        ausentes.some(a => a.length) ? el("tr", {class: "fila-ausencias"}, el("td", {}, el("b", {}, "Ausencias")), esAnalista(APP.usuario) ? null : el("td", {}),
          ausentes.map(lista => el("td", {class: "centro"}, lista.map(a => el("span", {class: "cal-ausente", title: `${a.persona} · ${a.tipo}`}, iniciales(a.persona)))))) : null,
        orden.map(fila => el("tr", {class: "clic", onclick: () => abrirTrazabilidad(fila.act.id)},
          el("td", {}, el("div", {class: "act-tit"}, `${fila.act.ramo} · ${fila.act.proceso}`), el("div", {class: "act-sub recortar"}, fila.act.actividad)),
          esAnalista(APP.usuario) ? null : el("td", {class: "act-sub"}, [...new Set(Object.values(fila.ejs).flatMap(e => e.encargados))].join(", ") || fila.act.responsables.join(", ")),
          dias.map(dia => celda(fila, dia))))))) : vacio("Nada vence esta semana con esos filtros."),
    {clase: "sin-relleno", accion: navegar}));
  c.append(leyendaCalendario());
}

/* ---------- ausencias ---------- */
function registrarAusenciaModal() {
  const u = APP.usuario;
  const personas = APP.usuarios.filter(x => x.rol !== "direccion" && puedeRegistrarAusencia(u, x.nombre)).map(x => x.nombre);
  if (!personas.length) return aviso("No hay personas a las que puedas registrar ausencias");
  const datos = {persona: personas[0], tipo: TIPOS_AUSENCIA[0], desde: iso(APP.ahora), hasta: iso(APP.ahora), reemplazo: ""};
  const fecha = clave => entradaFecha(datos[clave], v => { datos[clave] = v; });
  /* siempre hay una líder: si la ausente es una líder, se elige quién la reemplaza (revisa y aprueba lo del equipo) */
  const coordinacionLider = nombre => Object.keys(CATALOGO.lideres).find(c => CATALOGO.lideres[c] === nombre);
  const zonaReemplazo = el("div");
  const pintarReemplazo = () => {
    const coordinacion = coordinacionLider(datos.persona);
    const opciones = coordinacion ? APP.usuarios.filter(x => x.nombre !== datos.persona && x.rol !== "direccion").map(x => x.nombre) : [];
    datos.reemplazo = coordinacion ? (opciones.includes(datos.reemplazo) ? datos.reemplazo : opciones[0] || "") : "";
    zonaReemplazo.replaceChildren(...(coordinacion ? [campo("Líder de reemplazo", selector(opciones, datos.reemplazo, v => { datos.reemplazo = v; })),
      el("p", {class: "gris nota-detalle"}, `Mientras dure la ausencia, ${datos.reemplazo ? "esa persona" : "quien elijas"} hace de líder de ${coordinacion}: revisa y aprueba lo que marque el equipo.`)] : []));
  };
  pintarReemplazo();
  modal("Registrar ausencia", "Mientras dure, lo que le vence pasa a su backup o, si no hay, al líder", el("div", {class: "formulario"},
    personas.length > 1 ? campo("Persona", selector(personas, datos.persona, v => { datos.persona = v; pintarReemplazo(); })) : el("p", {class: "texto-modal"}, personas[0]),
    zonaReemplazo,
    campo("Tipo", selector(TIPOS_AUSENCIA, datos.tipo, v => { datos.tipo = v; })),
    el("div", {class: "rejilla-campos"}, campo("Desde", fecha("desde")), campo("Hasta", fecha("hasta")))), cerrar => [
    el("button", {class: "boton", onclick: cerrar}, "Cancelar"),
    el("button", {class: "boton primario", onclick: () => {
      if (!datos.desde) return aviso("Escribe la fecha de inicio como dd/mm/aaaa");
      if (!datos.hasta) return aviso("Escribe la fecha final como dd/mm/aaaa");
      if (coordinacionLider(datos.persona) && !datos.reemplazo) return aviso("Elige la líder de reemplazo");
      const ausencia = registrarAusencia(APP.estado, u, datos);
      guardar(); cerrar(); refrescar(); aviso("Ausencia registrada");
      resumenAusencia(ausencia, true);
    }}, "Registrar")]);
}

/* qué pasó con las tareas de la persona ausente: a quién quedaron, por qué, si ya se le avisó y el botón para avisarle */
function resumenAusencia(ausencia, recien = false) {
  const pases = pasesDeAusencia(APP.estado, ausencia), u = APP.usuario, rango = rangoAusencia(ausencia);
  const tarjetaPase = pase => {
    const avisado = avisoAusencia(ausencia, pase.a), esUsted = pase.a === u.nombre;
    return el("section", {class: "pase"},
      el("div", {class: "pase-enc"}, avatar(pase.a),
        el("div", {class: "cuerpo"}, el("b", {}, pase.a), el("div", {class: "act-sub"}, pase.aBackup ? "Backup de las actividades"
          : "Líder de la coordinación: las actividades no tienen backup o el backup también está ausente")),
        el("span", {class: "chip alerta"}, `${plural(pase.actividades.length, "actividad", "actividades")} · ${plural(pase.veces, "vencimiento", "vencimientos")}`)),
      el("ul", {class: "pase-estado"},
        el("li", {class: "bien-texto"}, icono("check", 2.5, 13), `En la app: ya le aparecen en su Inicio, Agenda y Calendario con el aviso de la ausencia, y las alertas le llegan a ${esUsted ? "ti" : "esta persona"}.`),
        esUsted ? null : el("li", {class: avisado ? "bien-texto" : "alerta-texto"}, icono(avisado ? "check" : "alerta", 2.5, 13),
          avisado ? `Por correo: ${avisado.por} preparó el aviso el ${fmtFechaHora(avisado.fecha)}.` : "Por correo: todavía no se le ha avisado.")),
      el("ul", {class: "pase-lista"}, pase.actividades.map(x => el("li", {},
        el("span", {}, el("b", {}, `${x.act.ramo} · ${x.act.proceso}`), ` · ${x.act.actividad}`), el("span", {class: "gris nowrap"}, fechasPase(x))))),
      esUsted ? null : el("button", {class: `boton chico${avisado ? "" : " primario"}`, onclick: () => vistaPreviaCorreo(correoReasignacion(ausencia, pase))},
        icono("correo", 2, 14), avisado ? "Avisar de nuevo" : `Avisar a ${pase.a.split(" ")[0]} por correo`));
  };
  modal(recien ? "Ausencia registrada" : `Ausencia de ${ausencia.persona}`, `${ausencia.persona} · ${ausencia.tipo.toLowerCase()} ${rango}`,
    el("div", {class: "resumen-ausencia"},
      ausencia.reemplazo ? el("div", {class: "aviso-linea info"}, icono("usuarios", 2, 15), `${ausencia.reemplazo} hace de líder mientras tanto: revisa y aprueba lo que marque el equipo.`) : null,
      pases.length ? [el("p", {class: "texto-modal"}, `Mientras dure la ausencia, ${plural(pases.reduce((s, p) => s + p.veces, 0), "vencimiento pasa", "vencimientos pasan")} a ${pases.map(p => p.a).join(" y ")}:`),
        pases.map(tarjetaPase)]
        : el("p", {class: "texto-modal"}, `Ninguna tarea cambia de responsable: a ${ausencia.persona.split(" ")[0]} no le vence nada pendiente en esos días, o sus actividades las comparte con alguien que sí está.`)),
    cerrar => [el("button", {class: "boton", onclick: cerrar}, "Cerrar")]);
}

/* aviso dentro de la app para quien recibe tareas de alguien ausente */
function avisoTareasRecibidas() {
  const u = APP.usuario, hoy = iso(APP.ahora);
  const recibidas = (APP.estado.ausencias || []).filter(a => a.hasta >= hoy)
    .map(a => ({a, pase: pasesDeAusencia(APP.estado, a).find(p => p.a === u.nombre)})).filter(x => x.pase);
  return recibidas.map(({a, pase}) => el("div", {class: "aviso-reasignacion", role: "status"}, icono("usuarios", 2, 18),
    el("div", {class: "cuerpo"}, el("b", {}, `Quedas a cargo de ${plural(pase.actividades.length, "actividad", "actividades")} de ${a.persona}`),
      el("span", {}, ` (${a.tipo.toLowerCase()} ${rangoAusencia(a)}). Te tocan ${pase.aBackup ? "porque eres su backup" : "porque no tienen backup"}: ${plural(pase.veces, "vencimiento", "vencimientos")} en tu agenda con la etiqueta “Pasa a”.`)),
    el("button", {class: "boton chico", onclick: () => resumenAusencia(a)}, "Ver cuáles")));
}

/* franja de ausencias vigentes y próximas, con el botón para registrar */
function franjaAusencias() {
  const u = APP.usuario, hoy = iso(APP.ahora), dia = d => fmtFecha(new Date(`${d}T00:00`));
  const lista = ausenciasVisibles().filter(a => a.hasta >= hoy).sort((a, b) => a.desde.localeCompare(b.desde));
  return el("div", {class: "franja-ausencias"},
    el("div", {class: "franja-tit"}, icono("usuarios", 2, 16), el("b", {}, "Ausencias")),
    el("div", {class: "franja-lista"}, lista.length ? lista.map(a => {
      const pases = pasesDeAusencia(APP.estado, a), quienes = pases.map(p => p.a);
      const faltan = pases.filter(p => p.a !== u.nombre && !avisoAusencia(a, p.a)).map(p => p.a);
      const soloTu = pases.length && pases.every(p => p.a === u.nombre);
      const estado = !pases.length ? null : soloTu ? el("span", {class: "chip"}, "Quedan contigo")
        : faltan.length ? el("span", {class: "chip alerta"}, `Falta avisar a ${faltan.join(", ")}`) : el("span", {class: "chip bien"}, "Avisado");
      return el("span", {class: "ausencia-chip"},
        el("button", {class: "ausencia-abrir", title: "Ver a quién pasan sus tareas y avisar", onclick: () => resumenAusencia(a)},
          el("span", {class: "cal-ausente"}, iniciales(a.persona)), el("b", {}, a.persona),
          el("span", {class: "gris"}, `${a.tipo} · ${a.desde === a.hasta ? dia(a.desde) : `${dia(a.desde)} – ${dia(a.hasta)}`} · ${quienes.length ? `pasa a ${quienes.join(", ")}` : "nada cambia de responsable"}`),
          estado),
        puedeRegistrarAusencia(u, a.persona) ? el("button", {class: "quitar", "aria-label": `Quitar ausencia de ${a.persona}`, title: "Quitar ausencia",
          onclick: () => { quitarAusencia(APP.estado, a.id); guardar(); refrescar(); aviso("Ausencia quitada"); }}, icono("cerrar", 2.5, 12)) : null);
    }) : el("span", {class: "gris"}, "Nadie ausente ni con ausencia próxima")),
    el("button", {class: "boton chico", onclick: registrarAusenciaModal}, icono("calendario", 2, 14), "Registrar ausencia"));
}

function vistaCalendario(c) {
  const f = APP.calendario, u = APP.usuario;
  const set = (k, v) => { f[k] = v; if (k === "ramo") f.proceso = ""; refrescar(); };
  tituloPagina(c, "Calendario", esAnalista(u) ? "Tus vencimientos día a día, con festivos y ausencias" : "Vencimientos del equipo día a día, con festivos y ausencias");
  const todas = ejecucionesVisibles(), lista = todas.filter(e => pasaFiltros(e, f));
  const filtrando = f.ramo || f.proceso || f.responsable || f.buscar;
  c.append(el("div", {class: "filtros"},
    campo("Vista", segmento([["mes", "Mes"], ["semana", "Semana"]], f.vista, v => set("vista", v))),
    buscador(f.buscar, v => set("buscar", v)),
    campo("Ramo", selector([...new Set(todas.map(e => e.act.ramo))].sort(), f.ramo, v => set("ramo", v), "Todos")),
    campo("Proceso", selector(procesosDe(todas, f.ramo), f.proceso, v => set("proceso", v), "Todos")),
    esAnalista(u) ? null : campo("Responsable", selector([...new Set(todas.flatMap(e => [...e.act.responsables, ...e.encargados]))].sort(), f.responsable, v => set("responsable", v), "Todos")),
    filtrando ? el("button", {class: "boton texto", onclick: () => { Object.assign(f, {ramo: "", proceso: "", responsable: "", buscar: ""}); refrescar(); }}, "Limpiar") : null));
  c.append(...avisoTareasRecibidas(), franjaAusencias());
  (f.vista === "semana" ? vistaSemana : vistaMes)(c, f, lista);
}
