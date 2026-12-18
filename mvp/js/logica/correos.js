/* Correos de alerta: a quién va cada uno (para y copia) según el nivel al que escaló, y qué ejecuciones incluye. */
"use strict";

const NOMBRE_DIRECCION = "Dirección de Operaciones";

/* correo configurado para una persona; vacío si aún no se ha definido */
const correoDe = nombre => APP.estado.correos?.[nombre] || "";

/* el responsable siempre va en "para"; el líder y la dirección van en copia cuando la alerta ya les llegó */
function destinatariosAlerta(ej) {
  const copia = [];
  if (NIVELES.indexOf(ej.nivel) >= 1) copia.push(CATALOGO.lideres[ej.act.coordinacion]);
  if (ej.nivel === "Dirección") copia.push(NOMBRE_DIRECCION);
  return {para: [...ej.encargados], copia: ej.reasignada ? [...ej.reasignada.de, ...copia].filter(n => !ej.encargados.includes(n)) : copia};
}

function correoAlerta(ej) {
  return {tipo: "alerta", ejecuciones: [ej], ...destinatariosAlerta(ej)};
}

/* aviso a quien recibe las tareas de una persona ausente; la persona y el líder van en copia */
function correoReasignacion(ausencia, pase) {
  const lider = CATALOGO.lideres[coordinacionDe(ausencia.persona)];
  return {tipo: "reasignacion", ausencia, pase, ejecuciones: pase.ids.map(id => ({id})), para: [pase.a], copia: [ausencia.persona, ...(pase.a === lider ? [] : [lider])]};
}

/* resumen de las alertas que le llegan a un usuario, para enviárselo a sí mismo o reenviarlo */
/* reporte diario de lo que no se ha logrado (envío automático) */
function correoDiario(usuario, {vencidas, pronto, riesgo, revisar = []}) {
  return {tipo: "diario", ejecuciones: vencidas, pronto, riesgo, revisar, para: [usuario.nombre], copia: [], rol: usuario.rol};
}

/* aviso a la líder de turno: una marca espera su aprobación y la demora ya cuenta (envío automático al marcar) */
function correoAprobacion(ej, lider) {
  return {tipo: "aprobacion", ejecuciones: [ej], para: [lider], copia: []};
}

/* lista del día de una analista (envío automático, si se activa para analistas) */
function correoTareas(usuario, tareas) {
  return {tipo: "tareas", ejecuciones: tareas.vencidas, ...tareas, para: [usuario.nombre], copia: [], rol: usuario.rol};
}

/* reporte periódico para directivos: mensual (mes cerrado) o semanal (lo corrido del mes) */
/* periodo: mensual, semanal o rango (con {desde, hasta}, el reporte a pedido) */
function correoDirectivo(usuario, periodo, rango = null) {
  return {tipo: "directivo", periodo, rango, ejecuciones: [], para: [usuario.nombre], copia: [], rol: usuario.rol};
}

function correoResumen(usuario, vencidas) {
  return {tipo: "resumen", ejecuciones: vencidas, para: [usuario.nombre], copia: [], rol: usuario.rol};
}

/* cargos a los que se escala a mano: el líder a la dirección; la dirección a los líderes de las coordinaciones con vencidas.
   El analista no tiene esta opción: el borrador se puede editar y las alertas son sobre su propio trabajo. */
function cargosAltos(usuario, vencidas) {
  const lideres = [...new Set(vencidas.map(e => CATALOGO.lideres[e.act.coordinacion]))];
  if (usuario.rol === "lider") return {opciones: [NOMBRE_DIRECCION], elegidos: [NOMBRE_DIRECCION]};
  return {opciones: lideres, elegidos: lideres};
}

/* informe de vencidas que un usuario envía a cargos altos; él queda en copia */
function correoEscalamiento(usuario, vencidas, para) {
  return {tipo: "escalamiento", ejecuciones: vencidas, para, copia: usuario.rol === "direccion" ? [] : [usuario.nombre], remitente: usuario};
}

/* personas sin correo configurado entre los destinatarios */
const sinCorreo = correo => [...correo.para, ...correo.copia].filter(n => !correoDe(n));
