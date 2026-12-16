/* Ausencias del equipo y a quién le queda cada ejecución: al responsable; si está ausente, a su backup; si tampoco está, al líder.
   Siempre hay una líder: si la de la coordinación está ausente, la de reemplazo que se dejó al registrar su ausencia. */
"use strict";

const TIPOS_AUSENCIA = ["Vacaciones", "Incapacidad", "Permiso", "Otra"];

const ausenciaDe = (estado, nombre, dia) => (estado.ausencias || []).find(a => a.persona === nombre && a.desde <= dia && dia <= a.hasta);
const backupDe = (estado, act) => estado.ajustes[act.id]?.backup || act.backup || "";
const esLider = nombre => Object.values(CATALOGO.lideres).includes(nombre);

/* quien hace de líder de una coordinación ese día (aaaa-mm-dd): la líder o, si está ausente, su reemplazo */
function liderDe(estado, coordinacion, dia) {
  const lider = CATALOGO.lideres[coordinacion] || "";
  return (lider && ausenciaDe(estado, lider, dia)?.reemplazo) || lider;
}

/* la analista que reemplaza a una líder ausente trabaja como líder de esa coordinación mientras dura la ausencia */
function usuarioVigente(estado, u, dia) {
  const base = u.base || u;
  if (base.rol !== "analista") return base;
  const coordinacion = Object.keys(CATALOGO.lideres).find(c => CATALOGO.lideres[c] !== base.nombre && liderDe(estado, c, dia) === base.nombre);
  return coordinacion ? {...base, rol: "lider", coordinacion, reemplazaA: CATALOGO.lideres[coordinacion], base} : base;
}

/* quién responde por la ejecución que vence en esa fecha y, si cambió, a quién se pasó y por qué */
function encargadosDe(estado, act, fecha) {
  const dia = iso(fecha), presentes = act.responsables.filter(n => !ausenciaDe(estado, n, dia));
  if (presentes.length) return {encargados: presentes, reasignada: null};
  const backup = backupDe(estado, act);
  const a = backup && !ausenciaDe(estado, backup, dia) ? backup : liderDe(estado, act.coordinacion, dia);
  return {encargados: [a], reasignada: {a, de: act.responsables, motivo: ausenciaDe(estado, act.responsables[0], dia).tipo, aBackup: a === backup}};
}

/* lo que pasa a otras personas durante una ausencia: por cada quien la recibe, las actividades y las fechas en que vencen (sin las ya cumplidas) */
function pasesDeAusencia(estado, ausencia) {
  const desde = new Date(`${ausencia.desde}T00:00`), hasta = new Date(`${ausencia.hasta}T00:00`), receptores = new Map();
  for (const act of CATALOGO.actividades.filter(a => a.responsables.includes(ausencia.persona))) {
    for (let m = inicioMes(desde); m <= hasta; m = inicioMes(m, 1)) {
      for (const {vence} of ventanasActividad(estado, act, m.getFullYear(), m.getMonth(), hasta)) {
        const dia = iso(vence);
        if (dia < ausencia.desde || dia > ausencia.hasta || estado.cumplimientos[`${act.id}|${dia}`]) continue;
        const {reasignada} = encargadosDe(estado, act, vence);
        if (!reasignada) continue;
        const r = receptores.get(reasignada.a) || receptores.set(reasignada.a, {a: reasignada.a, aBackup: reasignada.aBackup, actividades: new Map()}).get(reasignada.a);
        (r.actividades.get(act.id) || r.actividades.set(act.id, {act, fechas: []}).get(act.id)).fechas.push(vence);
      }
    }
  }
  return [...receptores.values()].map(r => {
    const actividades = [...r.actividades.values()];
    return {...r, actividades, veces: actividades.reduce((s, x) => s + x.fechas.length, 0), ids: actividades.flatMap(x => x.fechas.map(f => `${x.act.id}|${iso(f)}`))};
  });
}

/* último aviso por correo que se preparó a una persona sobre esta ausencia */
const avisoAusencia = (ausencia, nombre) => (ausencia.avisos || []).filter(v => v.a === nombre).pop();
