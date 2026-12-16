/* Acciones que cambian el estado guardado: cumplimientos, ajustes por actividad y reglas generales.
   Cada una cambia el estado en memoria y, con servidor, lo envía a la base (almacenamiento.js). */
"use strict";

const textoLimpio = texto => (texto || "").trim().replace(/^./, l => l.toUpperCase());

/* la marca de quien hace la actividad queda por revisar; la de quien revisa, aprobada de una vez. Devuelve si quedó aprobada */
function registrarCumplimiento(estado, ej, usuario, nota) {
  const fecha = new Date().toISOString(), aprobada = marcaAprobada(usuario, ej);
  estado.cumplimientos[ej.id] = {fecha, por: usuario.nombre, nota: textoLimpio(nota),
    ...(aprobada ? {revision: {fecha, por: usuario.nombre, nota: ""}} : {porRevisar: true})};
  enviarCambio("POST", "cumplimientos", {actividad: ej.act.id, vence: iso(ej.vence), nota});
  return aprobada;
}

/* la líder aprueba la marca (queda cumplida con la fecha de hoy) o la devuelve con el motivo (vuelve a quien la hace) */
function revisarCumplimiento(estado, ej, usuario, aprobar, nota) {
  const marca = estado.cumplimientos[ej.id], fecha = new Date().toISOString(), texto = textoLimpio(nota);
  if (aprobar) {
    delete marca.porRevisar;
    marca.revision = {fecha, por: usuario.nombre, nota: texto};
  } else {
    const devoluciones = (estado.devoluciones ??= {});
    devoluciones[ej.id] = [...(devoluciones[ej.id] || []), {fecha, por: usuario.nombre, motivo: texto, marca: {fecha: marca.fecha, por: marca.por, nota: marca.nota}}];
    delete estado.cumplimientos[ej.id];
  }
  enviarCambio("POST", "cumplimientos/revision", {actividad: ej.act.id, vence: iso(ej.vence), aprobar, nota: texto});
}

const enviarAjuste = (estado, act) => enviarCambio("PUT", `actividades/${encodeURIComponent(act.id)}/ajuste`, estado.ajustes[act.id]);

function ajustarEscalamientoActividad(estado, act, clave, dias) {
  const aj = estado.ajustes[act.id] ??= {};
  aj.escalamiento = {...(aj.escalamiento || {}), [clave]: Number(dias)};
  enviarAjuste(estado, act);
}

function definirMesAnual(estado, act, mes) {
  const aj = estado.ajustes[act.id] ??= {};
  aj.mesAnual = mes === "" || mes == null ? null : Number(mes);
  enviarAjuste(estado, act);
}

/* backup, criticidad y filial de una actividad: vacío vuelve a lo del check list o a "por definir" */
function definirDatoActividad(estado, act, clave, valor) {
  const aj = estado.ajustes[act.id] ??= {};
  if (valor) aj[clave] = valor;
  else delete aj[clave];
  enviarAjuste(estado, act);
}

/* reemplazo: quien hace de líder mientras la líder está ausente (obligatorio cuando la ausente es una líder) */
function registrarAusencia(estado, usuario, {persona, tipo, desde, hasta, reemplazo}) {
  const ausencia = {id: `${Date.now()}`, persona, tipo, desde, hasta: hasta < desde ? desde : hasta, por: usuario.nombre, avisos: [],
    ...(reemplazo ? {reemplazo} : {})};
  (estado.ausencias ??= []).push(ausencia);
  /* el aviso a quien recibe las tareas se arma sobre este mismo objeto: toma el id que le dé la base */
  enviarCambio("POST", "ausencias", {persona, tipo, desde, hasta: ausencia.hasta, reemplazo: reemplazo || null}).then(r => { if (r) ausencia.id = r.id; });
  return ausencia;
}

/* deja en la ausencia que se preparó el correo a quien recibe sus tareas */
function registrarAvisoAusencia(estado, idAusencia, a, usuario) {
  const ausencia = (estado.ausencias || []).find(x => x.id === idAusencia);
  if (ausencia) (ausencia.avisos ??= []).push({a, fecha: new Date().toISOString(), por: usuario.nombre});
  enviarCambio("POST", `ausencias/${encodeURIComponent(idAusencia)}/avisos`, {a});
}

function quitarAusencia(estado, id) {
  estado.ausencias = (estado.ausencias || []).filter(a => a.id !== id);
  enviarCambio("DELETE", `ausencias/${encodeURIComponent(id)}`);
}

const enviarReglas = estado => enviarCambio("PUT", "reglas", {...estado.escalamiento, meta: estado.meta});

function cambiarReglaGeneral(estado, clave, dias) {
  const e = estado.escalamiento;
  e[clave] = Number(dias);
  if (e.direccion <= e.lider) e.direccion = e.lider + 1;
  enviarReglas(estado);
}

function cambiarMeta(estado, meta) {
  estado.meta = Number(meta);
  enviarReglas(estado);
}

function definirAvatar(estado, nombre, tipo) {
  estado.avatares ??= {};
  estado.avatares[nombre] = tipo;
  enviarCambio("PUT", "avatar", {avatar: tipo});
}

function definirCorreo(estado, nombre, correo) {
  estado.correos ??= {};
  if (correo.trim()) estado.correos[nombre] = correo.trim();
  else delete estado.correos[nombre];
  enviarCambio("PUT", "correos", {nombre, correo: correo.trim()});
}

/* deja en la trazabilidad de cada ejecución que se preparó un aviso por correo */
function registrarAvisoCorreo(estado, ejecucionesAvisadas, usuario, tipo, para = []) {
  estado.avisos ??= {};
  const fecha = new Date().toISOString();
  for (const ej of ejecucionesAvisadas) (estado.avisos[ej.id] ??= []).push({fecha, por: usuario.nombre, tipo, para});
  if (ejecucionesAvisadas.length) enviarCambio("POST", "avisos", {ejecuciones: ejecucionesAvisadas.map(ej => ej.id), tipo, para});
}
