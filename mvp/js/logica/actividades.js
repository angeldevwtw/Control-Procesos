/* Crear, editar y dar de baja actividades desde la aplicación. Con servidor, la base asigna el código y devuelve la actividad
   como queda (Api/EndpointsActividades.cs); en la demo se guarda en el estado del navegador. Cada cambio queda con quién y qué cambió. */
"use strict";

const CAMPOS_ACTIVIDAD = {coordinacion: "Coordinación", ramo: "Ramo", proceso: "Proceso", actividad: "Actividad", regla: "Fechas",
  responsables: "Responsables", insumo: "Insumo", entregable: "Entregable", backup: "Backup", filial: "Filial", criticidad: "Criticidad", banderas: "Banderas",
  aseguradora: "Aseguradora", observaciones: "Observaciones", riesgos: "Riesgos", obligacion: "Obligación de WTW", factores: "Factores de riesgo"};
const TEXTOS_ACTIVIDAD = ["ramo", "proceso", "actividad", "insumo", "entregable", "aseguradora", "observaciones", "riesgos", "obligacion", "factores"];
const TIPOS_EDITABLES = ["diario", "semanal", "quincenal", "mensual", "anual"];

const ACTIVIDADES_DEL_CATALOGO = CATALOGO.actividades.slice();

/* en la demo: el check list más lo que se creó o editó en este navegador */
function incorporarActividades(estado) {
  if (CON_SERVIDOR) return;
  const propias = estado.actividades || {};
  CATALOGO.actividades = [...ACTIVIDADES_DEL_CATALOGO.map(a => propias[a.id] || a),
    ...Object.values(propias).filter(a => !ACTIVIDADES_DEL_CATALOGO.some(x => x.id === a.id))];
}

/* la regla con solo lo que aplica a su tipo, en el orden del servidor (NormalizarRegla), para compararla y guardarla */
function normalizarRegla(r) {
  const n = v => v === "" || v == null ? null : Number(v);
  const regla = {tipo: r.tipo};
  if (r.tipo === "semanal") regla.dias = [...new Set((r.dias || []).map(Number))].sort((a, b) => a - b);
  if (r.tipo === "quincenal") regla.cortes = (r.cortes || []).map(([d, h]) => [n(d), n(h)]);
  if (r.tipo === "mensual" || (r.tipo === "anual" && n(r.hasta) != null)) Object.assign(regla, {desde: n(r.desde), hasta: n(r.hasta)}, r.habil ? {habil: true} : {});
  if (r.tipo === "anual") return {tipo: "anual", mes: n(r.mes), ...(n(r.hasta) != null ? {desde: regla.desde, hasta: regla.hasta, ...(r.habil ? {habil: true} : {})} : {})};
  return regla;
}

function errorRegla(r) {
  const tope = r.habil ? 23 : 31;
  const rango = (d, h) => Number.isInteger(d) && Number.isInteger(h) && d >= 1 && h >= d && h <= tope;
  const dias = `Revisa los días: del 1 al ${tope}${r.habil ? " (días hábiles)" : ""}, y el primero no puede ser mayor que el último`;
  switch (r.tipo) {
    case "diario": return null;
    case "semanal": return r.dias.length && r.dias.every(d => d >= 1 && d <= 5) ? null : "Elige los días de la semana";
    case "quincenal": return r.cortes.length >= 1 && r.cortes.length <= 2 && r.cortes.every(([d, h]) => rango(d, h)) ? null : "Revisa los días de cada quincena";
    case "mensual": return rango(r.desde, r.hasta) ? null : dias;
    case "anual": return !Number.isInteger(r.mes) ? "Elige el mes" : r.hasta != null && !rango(r.desde, r.hasta) ? dias : null;
    default: return "Elige la periodicidad";
  }
}

function errorActividad(d) {
  if (!d.coordinacion) return "Elige la coordinación";
  if (!d.ramo.trim() || !d.proceso.trim() || !d.actividad.trim()) return "Faltan el ramo, el proceso o el nombre de la actividad";
  if (!d.entregable.trim()) return "Falta el entregable: es lo que la líder compara al revisar";
  if (!d.responsables.length) return "Elige al menos un responsable";
  if (d.backup && d.responsables.includes(d.backup)) return "El backup no puede ser uno de los responsables";
  return errorRegla(d.regla);
}

/* lo editable de una actividad, con backup, filial y criticidad vigentes (lo que la líder haya ajustado en la ficha) */
const fotoActividad = (estado, act) => ({
  coordinacion: act.coordinacion, ramo: act.ramo, proceso: act.proceso, actividad: act.actividad, regla: normalizarRegla(reglaDe(estado, act)),
  responsables: [...act.responsables], insumo: act.insumo || "", entregable: act.entregable || "", backup: backupDe(estado, act),
  filial: estado.ajustes[act.id]?.filial || act.filial || "", criticidad: estado.ajustes[act.id]?.criticidad || act.criticidad || "",
  banderas: [...banderasDe(act)].sort(),
  aseguradora: act.aseguradora || "", observaciones: act.observaciones || "", riesgos: act.riesgos || "", obligacion: act.obligacion || "", factores: act.factores || ""});

const diferenciasActividad = (antes, despues) => Object.keys(CAMPOS_ACTIVIDAD)
  .filter(k => JSON.stringify(antes[k]) !== JSON.stringify(despues[k])).map(campo => ({campo, antes: antes[campo], despues: despues[campo]}));

/* desde qué día rige un cambio de fechas: hoy, o el día siguiente al último vencimiento que ya está marcado */
function aplicaDesdeSugerido(estado, act) {
  const hoy = iso(APP.ahora);
  const marcadas = Object.keys(estado.cumplimientos).filter(id => id.startsWith(`${act.id}|`)).map(id => id.split("|")[1]).filter(d => d >= hoy).sort();
  if (!marcadas.length) return hoy;
  const d = new Date(`${marcadas[marcadas.length - 1]}T00:00`);
  d.setDate(d.getDate() + 1);
  return iso(d);
}

/* guarda la regla vigente para lo que vence antes de "desde" (como el servidor, ConReglaAnterior) */
function conReglaAnterior(estado, act, desde) {
  const anteriores = act.reglasAnteriores || [];
  if (act.vigenteDesde && desde <= act.vigenteDesde) return anteriores;
  const quedan = anteriores.filter(t => t.hasta <= desde);
  const vigente = anteriores.find(t => t.hasta > desde)?.regla || normalizarRegla(reglaDe(estado, act));
  return !quedan.length || quedan[quedan.length - 1].hasta < desde ? [...quedan, {hasta: desde, regla: vigente}] : quedan;
}

const cuerpoActividad = (d, aplicaDesde) => ({...d, aplicaDesde, backup: d.backup || null, filial: d.filial || null, criticidad: d.criticidad || null});

/* crea (act null) o edita; devuelve la actividad como quedó, o null si no se guardó */
async function guardarActividad(estado, usuario, act, datos, aplicaDesde) {
  const d = {...datos, regla: normalizarRegla(datos.regla), ...Object.fromEntries(TEXTOS_ACTIVIDAD.map(k => [k, (datos[k] || "").trim()]))};
  if (CON_SERVIDOR) {
    const guardada = await enviarCambio(act ? "PUT" : "POST", act ? `actividades/${encodeURIComponent(act.id)}` : "actividades", cuerpoActividad(d, aplicaDesde));
    if (guardada) ponerEnCatalogo(guardada);
    return guardada;
  }
  const antes = act ? fotoActividad(estado, act) : null;
  const cambiaRegla = act && JSON.stringify(antes.regla) !== JSON.stringify(d.regla);
  const id = act?.id || `A${String(Math.max(0, ...CATALOGO.actividades.map(a => Number(a.id.slice(1)) || 0)) + 1).padStart(3, "0")}`;
  const nueva = {...(act || {fechaPorConfirmar: false, comentarioFecha: "", backup: "", filial: "", vigenteDesde: aplicaDesde || iso(APP.ahora)}), id,
    ...Object.fromEntries(TEXTOS_ACTIVIDAD.map(k => [k, d[k]])), coordinacion: d.coordinacion, responsables: d.responsables,
    regla: d.regla, periodicidad: PERIODICIDADES[d.regla.tipo], banderas: [...(d.banderas || [])].sort(),
    ...(cambiaRegla ? {reglasAnteriores: conReglaAnterior(estado, act, aplicaDesde || iso(APP.ahora)), fechaPorConfirmar: false, comentarioFecha: ""} : {})};
  const aj = estado.ajustes[id] ??= {};
  for (const k of ["backup", "filial", "criticidad"]) d[k] ? aj[k] = d[k] : delete aj[k];
  delete aj.mesAnual;
  const cambios = act ? diferenciasActividad(antes, fotoActividad(estado, nueva)) : [];
  if (!act || cambios.length) registrarCambioActividad(estado, id, usuario, act ? "editada" : "creada", cambios);
  (estado.actividades ??= {})[id] = nueva;
  ponerEnCatalogo(nueva);
  return nueva;
}

async function cambiarBajaActividad(estado, usuario, act, baja) {
  if (CON_SERVIDOR) {
    const guardada = await enviarCambio("PUT", `actividades/${encodeURIComponent(act.id)}/baja`, {baja});
    if (guardada) ponerEnCatalogo(guardada);
    return guardada;
  }
  const nueva = {...act, baja: baja ? iso(APP.ahora) : null};
  registrarCambioActividad(estado, act.id, usuario, baja ? "baja" : "reactivada", []);
  (estado.actividades ??= {})[act.id] = nueva;
  ponerEnCatalogo(nueva);
  return nueva;
}

function registrarCambioActividad(estado, id, usuario, tipo, detalle) {
  ((estado.cambiosActividad ??= {})[id] ??= []).push({fecha: new Date().toISOString(), por: usuario.nombre, tipo, detalle});
}

function ponerEnCatalogo(act) {
  const i = CATALOGO.actividades.findIndex(a => a.id === act.id);
  if (i >= 0) CATALOGO.actividades[i] = act;
  else CATALOGO.actividades.push(act);
}

/* quién puede crear y editar: la líder en su coordinación (también su reemplazo) y la dirección en todas */
const puedeEditarActividades = u => puede(u, "configurar");
const puedeEditarActividad = (u, act) => puedeEditarActividades(u) && (!u.coordinacion || act.coordinacion === u.coordinacion);
