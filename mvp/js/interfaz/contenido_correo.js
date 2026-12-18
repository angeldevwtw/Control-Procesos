/* Contenido de los correos de alerta (asunto, textos, detalle y escalamiento): lo mismo sirve para el HTML, el texto plano y el envío automático. No usa la pantalla. */
"use strict";

const TONO_NIVEL = {Analista: "neutro", "Líder": "alerta", "Dirección": "mal"};

const saludo = nombres => `Hola, ${nombres.map(n => n === NOMBRE_DIRECCION ? n : n.split(" ")[0]).join(" y ")}:`;

/* ---------- contenido (lo mismo sirve para el HTML y para el texto plano) ---------- */
function contenidoAlerta(correo) {
  const ej = correo.ejecuciones[0], a = ej.act, fechas = fechasEscalamiento(APP.estado, ej), alcanzado = NIVELES.indexOf(ej.nivel);
  const escalada = ej.nivel === "Analista" ? "" : ` · escalada a ${ej.nivel.toLowerCase()}`;
  return {
    tipo: "alerta",
    asunto: `[Control de procesos] ${a.ramo} · ${a.proceso}: vencida hace ${fmtDias(ej.atraso)}${escalada}`,
    preencabezado: `${a.actividad} · ${a.responsables.join(", ")}`,
    etiqueta: {texto: ej.nivel === "Analista" ? "Alerta al responsable" : `Escalada a ${ej.nivel.toLowerCase()}`, tono: TONO_NIVEL[ej.nivel], flecha: ej.nivel !== "Analista"},
    titulo: `Actividad vencida hace ${fmtDias(ej.atraso)}`,
    subtitulo: `${a.ramo} · ${a.proceso}`,
    saludo: saludo(correo.para),
    intro: "La siguiente actividad venció y todavía no está marcada como cumplida en la herramienta.",
    detalles: [
      ["Actividad", a.actividad], ["Ramo y proceso", `${a.ramo} · ${a.proceso}`], ["Responsable", a.responsables.join(", ")],
      ["Vencía", fmtFechaLarga(ej.vence)], ["Atraso", fmtDias(ej.atraso), TONO_NIVEL[ej.nivel] === "neutro" ? "alerta" : TONO_NIVEL[ej.nivel]],
      ...(a.entregable ? [["Entregable esperado", a.entregable]] : []),
    ],
    escalamiento: NIVELES.map((nivel, i) => ({
      nivel: nivel === "Líder" ? `Líder · ${CATALOGO.lideres[a.coordinacion]}` : nivel, tono: TONO_NIVEL[nivel], alcanzado: i <= alcanzado,
      detalle: `${i <= alcanzado ? "Desde el" : "Le llega el"} ${fmtFecha(fechas[nivel])}`,
    })),
    cierre: "Cuando se marque en la herramienta, con la descripción de lo que se hizo, y la líder la apruebe, la alerta deja de escalar.",
  };
}

/* cada fila dice qué actividad es (código y nombre) y, debajo, dónde está y quién la hace */
const tituloActividad = a => `${a.id} · ${a.actividad}`;
const dondeYQuien = (a, quien = a.responsables.join(", ")) => `${a.ramo} · ${a.proceso} · ${quien}`;

/* filas de lo que vence pronto y de lo que está en riesgo (reporte diario) */
const filaPronto = e => ({titulo: tituloActividad(e.act), responsable: dondeYQuien(e.act), verbo: "vence el", vence: fmtFecha(e.vence),
  atraso: e.estado === "Vence hoy" ? "Vence hoy" : `En ${fmtDias(habilesEntre(APP.ahora, e.vence))}`});
const filaRevisar = e => ({titulo: tituloActividad(e.act), responsable: dondeYQuien(e.act, `la marcó ${e.porRevisar.por} el ${fmtFecha(new Date(e.porRevisar.fecha))}`),
  verbo: e.atraso ? "venció el" : "vence el", vence: fmtFecha(e.vence), atraso: e.atraso ? `${fmtDias(e.atraso)} de atraso` : "En plazo"});
const filaRiesgo = r => ({titulo: tituloActividad(r.act), responsable: dondeYQuien(r.act), verbo: "la última vencía el", vence: fmtFecha(r.ultima.vence),
  atraso: `${r.fallas} de las últimas ${r.de} tarde`});

/* el nivel al que llegó una vencida, dicho para quien lee el correo */
const GRUPO_NIVEL = {"Dirección": "Ya escaladas a la dirección", "Líder": "Escaladas a la líder", Analista: "Todavía con la analista"};

/* reporte diario: lo vencido que llegó al nivel del usuario, lo que vence pronto y lo que viene fallando */
function contenidoDiario(correo) {
  const base = contenidoResumen(correo), lista = correo.ejecuciones, {pronto, riesgo} = correo, revisar = correo.revisar || [];
  const conDireccion = lista.some(e => e.nivel === "Dirección");
  const partes = [[revisar.length, "por revisar", "por revisar"], [lista.length, "vencida", "vencidas"], [pronto.length, "vence pronto", "vencen pronto"], [riesgo.length, "en riesgo", "en riesgo"]]
    .filter(([n]) => n).map(([n, uno, varios]) => plural(n, uno, varios));
  const titulo = revisar.length ? `${plural(revisar.length, "actividad marcada espera", "actividades marcadas esperan")} tu aprobación`
    : lista.length ? base.titulo : pronto.length ? `${plural(pronto.length, "actividad vence", "actividades vencen")} pronto`
    : `${plural(riesgo.length, "actividad", "actividades")} en riesgo`;
  const que = [revisar.length ? "actividades que tu equipo marcó como hechas y esperan tu aprobación" : null,
    lista.length ? "actividades que ya pasaron su fecha y todavía no están cumplidas" : null,
    pronto.length ? `actividades tuyas que vencen en los próximos ${DIAS_AVISO} días hábiles` : null,
    riesgo.length ? "actividades que en sus últimas entregas vienen saliendo tarde" : null].filter(Boolean);
  const aQuien = !lista.length ? "" : correo.rol === "direccion" ? " Aquí solo están las vencidas que llevan más días de atraso: las demás las sigue cada líder."
    : correo.rol === "lider" ? " Son las de tu coordinación." : "";
  return {
    ...base,
    tipo: "diario",
    asunto: `[Control de procesos] Reporte diario: ${partes.join(", ")}`,
    preencabezado: partes.join(" · "),
    etiqueta: {texto: "Reporte diario", tono: conDireccion ? "mal" : lista.length ? "alerta" : "info"},
    titulo,
    intro: `Este es el resumen de hoy. Te escribimos porque hay ${que.length > 1 ? `${que.slice(0, -1).join(", ")} y ${que[que.length - 1]}` : que[0]}.${aQuien}`,
    conteos: [...(revisar.length ? [{nivel: "Por aprobar", n: revisar.length, tono: revisar.some(e => e.atraso) ? "mal" : "info"}] : []),
      {nivel: "Vencidas", n: lista.length, tono: conDireccion ? "mal" : "alerta"},
      ...(correo.rol === "analista" ? [{nivel: "Vencen pronto", n: pronto.length, tono: "info"}] : []),
      ...(correo.rol === "direccion" ? [] : [{nivel: "Saliendo tarde", n: riesgo.length, tono: "neutro"}])],
    grupos: [...(revisar.length ? [{nivel: "Esperan tu aprobación", tono: "info", filas: revisar.map(filaRevisar)}] : []),
      ...base.grupos,
      ...(pronto.length ? [{nivel: "Vencen en los próximos días", tono: "info", filas: pronto.map(filaPronto)}] : []),
      ...(riesgo.length ? [{nivel: "Vienen saliendo tarde", tono: "neutro", filas: riesgo.map(filaRiesgo)}] : [])],
    cierre: [
      lista.length || revisar.length ? "¿Cómo sale una actividad de esta lista? La analista la marca como hecha en la herramienta, con lo que hizo, y la líder la aprueba." : null,
      lista.length ? "Mientras no se cumpla, a medida que suman días de atraso sube de nivel: primero la analista, después la líder y por último la dirección." : null,
      pronto.length || riesgo.length ? "Lo que vence en los próximos días y lo que viene saliendo tarde son solo avisos para adelantarse: no suben de nivel." : null,
    ].filter(Boolean).join(" "),
  };
}

/* lista del día de una analista: qué hacer y en qué orden. Cada fila dice su criticidad (si está definida), si la cubre por otra persona, si ya escaló y por qué se la devolvieron */
const textoCriticidad = act => criticidadDe(act) ? `Criticidad ${criticidadDe(act).toLowerCase()}` : null;
const QUIEN_LA_VE = {"Líder": "ya la ve tu líder", "Dirección": "ya la ve la dirección"};

function lineaTarea(e) {
  const d = e.devoluciones[e.devoluciones.length - 1];
  return [textoCriticidad(e.act), e.act.ramo, e.act.proceso, e.reasignada ? `la cubres por ${e.reasignada.de.join(", ")}` : null,
    QUIEN_LA_VE[e.nivel], d ? `${d.por.split(" ")[0]} la devolvió: «${d.motivo}»` : null].filter(Boolean).join(" · ");
}

function contenidoTareas(correo) {
  const {vencidas, devueltas, hoy, pronto} = correo, total = vencidas.length + devueltas.length + hoy.length + pronto.length;
  const fila = (e, atraso, verbo = e.atraso ? "venció el" : "vence el") => ({titulo: tituloActividad(e.act), responsable: lineaTarea(e), verbo, vence: fmtFecha(e.vence), atraso});
  const grupos = [
    {nivel: "Urgente: vencidas", tono: "mal", filas: vencidas.map(e => fila(e, `${fmtDias(e.atraso)} de atraso`))},
    {nivel: "Devueltas por tu líder: corrígelas y vuelve a marcarlas", tono: "alerta", filas: devueltas.map(e => fila(e, "Corregir"))},
    {nivel: "Vencen hoy", tono: "alerta", filas: hoy.map(e => fila(e, "Hoy"))},
    {nivel: `Vencen en los próximos ${DIAS_AVISO} días hábiles`, tono: "info", filas: pronto.map(e => fila(e, `En ${fmtDias(habilesEntre(APP.ahora, e.vence))}`))},
  ].filter(g => g.filas.length).map((g, i) => ({...g, nivel: `${i + 1}. ${g.nivel}`}));
  const partes = [[vencidas.length, "vencida", "vencidas"], [devueltas.length, "devuelta", "devueltas"], [hoy.length, "vence hoy", "vencen hoy"], [pronto.length, "vence pronto", "vencen pronto"]]
    .filter(([n]) => n).map(([n, uno, varios]) => plural(n, uno, varios));
  const escaladas = vencidas.filter(e => QUIEN_LA_VE[e.nivel]).length;
  return {
    tipo: "tareas",
    asunto: `[Control de procesos] Tu lista de hoy: ${partes.join(", ")}`,
    preencabezado: partes.join(" · "),
    etiqueta: {texto: "Tu lista de hoy", tono: vencidas.some(e => e.nivel === "Dirección") ? "mal" : vencidas.length ? "alerta" : "info"},
    titulo: total === 1 ? "Tienes 1 actividad pendiente" : `Tienes ${total} actividades pendientes`,
    subtitulo: `Corte al ${fmtFechaLarga(APP.ahora).toLowerCase()}`,
    saludo: saludo(correo.para),
    intro: "Esta es tu lista de hoy en orden de prioridad: empieza por el grupo 1. Dentro de cada grupo van primero las de criticidad alta."
      + (!escaladas ? "" : escaladas === vencidas.length ? ` ${vencidas.length === 1 ? "Tu vencida ya llegó" : "Tus vencidas ya llegaron"} a tu líder o a la dirección.`
        : ` ${escaladas === 1 ? "Una de tus vencidas ya llegó" : `${escaladas} de tus vencidas ya llegaron`} a tu líder o a la dirección.`),
    conteos: [{nivel: "Vencidas", n: vencidas.length, tono: "mal"}, ...(devueltas.length ? [{nivel: "Devueltas", n: devueltas.length, tono: "alerta"}] : []),
      {nivel: "Vencen hoy", n: hoy.length, tono: "alerta"}, {nivel: "Próximos días", n: pronto.length, tono: "info"}],
    grupos,
    cierre: "Cuando termines cada una, márcala en la herramienta con lo que hiciste: tu líder la aprueba y sale de la lista."
      + (vencidas.length ? " Mientras una vencida no se cumpla, con los días de atraso le llega primero a tu líder y después a la dirección." : ""),
  };
}

function contenidoResumen(correo) {
  const lista = correo.ejecuciones, niveles = [...NIVELES].reverse();
  return {
    tipo: "resumen",
    asunto: `[Control de procesos] Resumen de alertas: ${plural(lista.length, "actividad vencida", "actividades vencidas")}`,
    preencabezado: niveles.map(n => `${n}: ${lista.filter(e => e.nivel === n).length}`).join(" · "),
    etiqueta: {texto: "Resumen de alertas", tono: lista.some(e => e.nivel === "Dirección") ? "mal" : "alerta"},
    titulo: `${plural(lista.length, "actividad vencida", "actividades vencidas")} sin cumplir`,
    subtitulo: `Corte al ${fmtFechaLarga(APP.ahora).toLowerCase()}`,
    saludo: saludo(correo.para),
    intro: correo.rol === "analista" ? "Estas son las actividades a tu cargo que vencieron y todavía no están marcadas como cumplidas."
      : "Estas son las actividades que vencieron, no se han marcado como cumplidas y ya llegaron a tu nivel.",
    conteos: niveles.map(n => ({nivel: n, n: lista.filter(e => e.nivel === n).length, tono: TONO_NIVEL[n]})),
    grupos: niveles.map(n => ({nivel: GRUPO_NIVEL[n], tono: TONO_NIVEL[n], filas: lista.filter(e => e.nivel === n).map(e => ({
      titulo: tituloActividad(e.act), responsable: dondeYQuien(e.act), verbo: "venció el", vence: fmtFecha(e.vence), atraso: `${fmtDias(e.atraso)} de atraso`}))}))
      .filter(g => g.filas.length),
    cierre: "Al marcarlas en la herramienta y aprobarlas la líder dejan de escalar. El detalle de cada una está en la pantalla Alertas.",
  };
}

function contenidoEscalamiento(correo) {
  const r = correo.remitente, base = contenidoResumen(correo), n = correo.ejecuciones.length;
  const ambito = r.coordinacion ? `de ${r.coordinacion}` : "de las coordinaciones";
  return {
    ...base,
    tipo: "escalamiento",
    asunto: `[Control de procesos] Actividades vencidas ${ambito}: ${plural(n, "pendiente", "pendientes")}`,
    etiqueta: {texto: "Informe para seguimiento", tono: base.etiqueta.tono},
    titulo: `${plural(n, "actividad vencida", "actividades vencidas")} ${ambito}`,
    intro: `${r.nombre} (${ROLES[r.rol].nombre.toLowerCase()}) te comparte las actividades ${ambito} que vencieron y todavía no están marcadas como cumplidas, para su seguimiento.`,
    cierre: "Cada actividad se puede revisar en la herramienta, en Alertas o en su trazabilidad. Al marcarlas y aprobarlas la líder dejan de escalar.",
  };
}

const diaIso = d => new Date(`${d}T00:00`);
const rangoAusencia = a => a.desde === a.hasta ? `el ${fmtFechaLarga(diaIso(a.desde)).toLowerCase()}` : `del ${fmtFecha(diaIso(a.desde))} al ${fmtFecha(diaIso(a.hasta))}`;

/* cuándo vence cada actividad durante la ausencia: las diarias se resumen en cantidad de días */
function fechasPase(x) {
  if (x.fechas.length > 3) return `${x.fechas.length} veces (${fmtFecha(x.fechas[0])} a ${fmtFecha(x.fechas[x.fechas.length - 1])})`;
  return x.fechas.map(fmtFecha).join(", ");
}

function contenidoReasignacion(correo) {
  const {ausencia: a, pase} = correo, n = pase.actividades.length, rango = rangoAusencia(a);
  const porque = pase.aBackup ? "eres su backup" : "no tienen backup definido o el backup también está ausente, y en ese caso quedan con el líder";
  return {
    tipo: "reasignacion",
    asunto: `[Control de procesos] Quedas a cargo de ${plural(n, "actividad", "actividades")} de ${a.persona} (${a.tipo.toLowerCase()} ${rango})`,
    preencabezado: `${a.persona} estará ausente ${rango}: ${plural(pase.veces, "vencimiento pasa", "vencimientos pasan")} a ti`,
    etiqueta: {texto: "Tareas reasignadas por ausencia", tono: "alerta"},
    titulo: `Quedas a cargo de ${plural(n, "actividad", "actividades")} de ${a.persona}`,
    subtitulo: `${a.tipo} · ${rango}`,
    saludo: saludo([pase.a]),
    intro: `${a.persona} estará ausente (${a.tipo.toLowerCase()}) ${rango}. Mientras tanto, estas actividades quedan a tu cargo porque ${porque}. Ya aparecen en tu agenda, puedes marcarlas y, si se vencen, las alertas te llegan a ti.`,
    detalles: [["Persona ausente", a.persona], ["Motivo", a.tipo], ["Fechas", rango], ["Queda a cargo", `${pase.a} (${pase.aBackup ? "backup" : "líder"})`],
      ["Total", `${plural(n, "actividad", "actividades")} · ${plural(pase.veces, "vencimiento", "vencimientos")}`]],
    tareas: pase.actividades.map(x => ({titulo: `${x.act.ramo} · ${x.act.proceso}`, detalle: x.act.actividad, fechas: fechasPase(x)})),
    cierre: `Cuando ${a.persona.split(" ")[0]} regrese, las actividades vuelven a su responsable. Lo que marques queda en la trazabilidad con tu nombre.`,
  };
}

/* aviso a la líder: la marca cuenta como cumplida el día que se aprueba, así que si vence hoy o ya venció, cada día sin aprobar
   la deja tarde o la acerca a la dirección. Se arma como una alerta (detalle y escalamiento) para usar la misma plantilla */
function contenidoAprobacion(correo) {
  const ej = correo.ejecuciones[0], a = ej.act, m = ej.porRevisar, fechas = fechasEscalamiento(APP.estado, ej);
  const alcanzado = ej.atraso ? NIVELES.indexOf(ej.nivel) : -1, siguiente = NIVELES.slice(1).find((n, i) => i + 1 > alcanzado);
  const urgencia = ej.atraso ? `lleva ${fmtDias(ej.atraso)} de atraso` : "vence hoy";
  const consejo = !ej.atraso ? "Si la apruebas hoy queda cumplida a tiempo; desde mañana contaría como cumplida tarde."
    : siguiente ? `Cuenta como cumplida el día en que la apruebes y mientras tanto sigue sumando atraso: sin tu aprobación escala a ${siguiente === "Líder" ? "la líder" : "la dirección"} el ${fmtFecha(fechas[siguiente])}.`
    : "Ya está escalada a la dirección: al aprobarla deja de escalar.";
  const tono = !ej.atraso ? "info" : ej.nivel === "Dirección" ? "mal" : "alerta";
  return {
    tipo: "alerta",
    asunto: `[Control de procesos] Por aprobar: ${tituloActividad(a)} (${urgencia})`,
    preencabezado: `${m.por} la marcó como hecha · ${urgencia}`,
    etiqueta: {texto: "Espera tu aprobación", tono},
    titulo: `${m.por.split(" ")[0]} marcó una actividad que ${urgencia}`,
    subtitulo: `${a.ramo} · ${a.proceso}`,
    saludo: saludo(correo.para),
    intro: `${m.por} la marcó como hecha y espera tu aprobación. ${consejo}`,
    detalles: [
      ["Actividad", tituloActividad(a)], ["Ramo y proceso", `${a.ramo} · ${a.proceso}`], ["Marcada por", `${m.por}, ${fmtFechaHora(m.fecha)}`],
      ["Qué se hizo", m.nota || "Sin descripción"], ["Vence", fmtFechaLarga(ej.vence)], ["Estado", urgencia[0].toUpperCase() + urgencia.slice(1), tono === "info" ? "alerta" : tono],
    ],
    escalamiento: NIVELES.map((nivel, i) => ({
      nivel: nivel === "Líder" ? `Líder · ${CATALOGO.lideres[a.coordinacion]}` : nivel, tono: TONO_NIVEL[nivel], alcanzado: i <= alcanzado,
      detalle: `${i <= alcanzado ? "Desde el" : "Le llega el"} ${fmtFecha(fechas[nivel])}`,
    })),
    cierre: "Apruébala, o devuélvela con el motivo, desde tu Inicio o desde la ficha de la actividad en la herramienta. Este aviso sale sólo cuando lo marcado vence hoy o ya venció; lo demás te llega en el reporte diario.",
  };
}

const contenidoDe = correo => ({alerta: contenidoAlerta, resumen: contenidoResumen, diario: contenidoDiario, tareas: contenidoTareas, escalamiento: contenidoEscalamiento,
  reasignacion: contenidoReasignacion, directivo: contenidoDirectivo, aprobacion: contenidoAprobacion})[correo.tipo](correo);

function textoPlano(c, maximoFilas = Infinity, {automatico = false} = {}) {
  const lineas = [c.saludo, "", c.intro, ""];
  if (c.tipo === "alerta") {
    lineas.push(...c.detalles.map(([k, v]) => `${k}: ${v}`), "", "Escalamiento: " + c.escalamiento.map(p => `${p.nivel} (${p.detalle.toLowerCase()})`).join(" → "));
  } else if (c.tipo === "reasignacion") {
    lineas.push(...c.detalles.map(([k, v]) => `${k}: ${v}`), "", "ACTIVIDADES A TU CARGO");
    c.tareas.forEach((t, i) => { if (i < maximoFilas) lineas.push(`- ${t.titulo}: ${t.detalle} · vence ${t.fechas}`); });
    if (c.tareas.length > maximoFilas) lineas.push(`…y ${c.tareas.length - maximoFilas} más en la Agenda.`);
  } else if (c.tipo === "directivo") {
    lineas.push(...textoDirectivo(c));
  } else {
    let n = 0;
    for (const g of c.grupos) {
      lineas.push(`${g.nivel.toUpperCase()} (${g.filas.length})`);
      for (const f of g.filas) if (n++ < maximoFilas) lineas.push(`- ${f.titulo} · ${f.responsable} · ${f.verbo || "vencía"} ${f.vence} · ${f.atraso}`);
      lineas.push("");
    }
    const total = c.grupos.reduce((s, g) => s + g.filas.length, 0);
    if (total > maximoFilas) lineas.push(`…y ${total - maximoFilas} más en la pantalla Alertas.`, "");
  }
  lineas.push("", c.cierre, "", "Control de Procesos Empleados");
  if (automatico) lineas.push("", `Abrir Control de Procesos: ${URL_CONTROL}`, "", NO_RESPONDER);
  return lineas.join("\r\n");
}
