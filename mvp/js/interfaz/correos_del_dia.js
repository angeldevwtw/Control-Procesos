/* Los correos automáticos de un día, con las mismas reglas de la pantalla. No lo carga la pantalla: lo usan el envío
   desde el servidor (servidor/ControlProcesos/Envio) y el script de Outlook (automatizacion/armar_alertas.js).
   Cada día hábil: reporte diario a quien tenga algo vencido, por vencer o en riesgo, y aviso a quien recibe las tareas
   de una persona el primer día hábil de su ausencia. El primer día hábil del mes, el reporte mensual para directivos;
   el primer día hábil de la semana, el semanal. opciones.reporte ("mensual" o "semanal") lo arma aunque no sea su día.
   opciones.personas: quiénes pueden recibir los reportes ({nombre, rol, coordinacion}); el servidor pasa los usuarios
   de la base y, sin ella, son los de la demo. */
"use strict";

const OPCIONES_CORREOS = {
  destinatarios: {lideres: true, direccion: true, analistas: false},
  reporte_directivo: {mensual: true, semanal: true, destinatarios: {direccion: true, lideres: true}},
  avisos_ausencia: true,
};

function primerHabilDesde(desde) {
  const d = new Date(`${desde}T00:00`);
  while (!esHabil(d)) d.setDate(d.getDate() + 1);
  return iso(d);
}

const lunesDeLaSemana = d => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return x; };

/* Aviso inmediato a la líder de turno (o a quien la reemplaza) cuando alguien marca una ejecución que vence hoy o ya venció:
   cuenta como cumplida el día de la aprobación, así que su demora la deja tarde o la hace escalar. Lo que vence después no lo
   necesita: sale en el reporte diario. null si no aplica (no está por revisar, la marcó la propia líder o no hay líder). */
function avisoAprobacion(estado, ahora, {actividad, vence}) {
  globalThis.APP = {estado, ahora, usuario: null, cache: {}};
  const hoy = iso(ahora);
  if (vence > hoy) return null;
  const mes = inicioMes(new Date(`${vence}T00:00`));
  const ej = ejecuciones(estado, mes, mes, ahora).find(e => e.act.id === actividad && iso(e.vence) === vence && e.porRevisar);
  if (!ej) return null;
  const lider = liderDe(estado, ej.act.coordinacion, hoy);
  if (!lider || lider === ej.porRevisar.por) return null;
  const c = contenidoDe(correoAprobacion(ej, lider));
  return {destinatario: lider, rol: "aviso de aprobación", correo: estado.correos?.[lider] || "", alertas: 1,
    asunto: c.asunto, html: htmlCorreo(c, "cid:logo-wtw", {automatico: true}), texto: textoPlano(c, Infinity, {automatico: true})};
}

function correosDelDia(estado, ahora, opciones = {}) {
  const op = {...OPCIONES_CORREOS, ...opciones};
  globalThis.APP = {estado, ahora, usuario: null, cache: {}};
  const como = u => { APP.usuario = u; APP.cache = {}; };
  const hoy = iso(ahora), correos = [], personas = op.personas || usuarios();
  const agregar = (destinatario, rol, correo, alertas) => {
    const c = contenidoDe(correo);
    correos.push({destinatario, rol, correo: estado.correos?.[destinatario] || "", alertas,
      asunto: c.asunto, html: htmlCorreo(c, "cid:logo-wtw", {automatico: true}), texto: textoPlano(c, Infinity, {automatico: true})});
  };

  const roles = op.destinatarios;
  /* quien reemplaza a una líder ausente recibe el reporte de líder */
  const vigentes = personas.map(u => usuarioVigente(estado, u, hoy));
  for (const u of vigentes.filter(u => (u.rol === "lider" && roles.lideres) || (u.rol === "direccion" && roles.direccion) || (u.rol === "analista" && roles.analistas))) {
    como(u);
    if (u.rol === "analista") {
      const tareas = tareasDeHoy(u), n = tareas.vencidas.length + tareas.devueltas.length + tareas.hoy.length + tareas.pronto.length;
      if (n) agregar(u.nombre, u.rol, correoTareas(u, tareas), n);
      continue;
    }
    const diario = reporteDiario(u);
    const n = diario.vencidas.length + diario.pronto.length + diario.riesgo.length + diario.revisar.length;
    if (n) agregar(u.nombre, u.rol, correoDiario(u, diario), n);
  }

  const rd = op.reporte_directivo;
  const toca = {mensual: rd.mensual !== false && primerHabilDesde(iso(new Date(ahora.getFullYear(), ahora.getMonth(), 1))) === hoy,
    semanal: rd.semanal !== false && primerHabilDesde(iso(lunesDeLaSemana(ahora))) === hoy};
  const dest = rd.destinatarios || OPCIONES_CORREOS.reporte_directivo.destinatarios;
  for (const periodo of ["mensual", "semanal"].filter(p => op.reporte ? op.reporte === p : toca[p])) {
    for (const u of vigentes.filter(x => (x.rol === "direccion" && dest.direccion) || (x.rol === "lider" && dest.lideres))) {
      como(u);
      agregar(u.nombre, `reporte ${periodo}`, correoDirectivo(u, periodo), 0);
    }
  }

  if (op.avisos_ausencia !== false) {
    for (const ausencia of estado.ausencias || []) {
      if (primerHabilDesde(ausencia.desde) !== hoy) continue;
      for (const pase of pasesDeAusencia(estado, ausencia)) {
        agregar(pase.a, "aviso de ausencia", correoReasignacion(ausencia, pase), pase.veces);
        correos[correos.length - 1].ausencia = ausencia.id;
      }
    }
  }
  return {fecha: hoy, dia_habil: esHabil(ahora), correos};
}
