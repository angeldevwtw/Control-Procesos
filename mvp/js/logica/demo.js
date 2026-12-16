/* Datos de demostración: seis meses de cumplimientos inventados con un azar fijo. */
"use strict";

function aleatorio(semilla) {
  return () => {
    semilla |= 0; semilla = (semilla + 0x6D2B79F5) | 0;
    let t = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function notaDemo(act, azar) {
  const opciones = [act.entregable && `${act.entregable} guardado en la carpeta del proceso`, "Correo de confirmación enviado", "Base de control actualizada", act.entregable && `Se envió: ${act.entregable.toLowerCase()}`].filter(Boolean);
  return azar() < .55 ? opciones[Math.floor(azar() * opciones.length)] : "";
}

function crearDemo(hoy = new Date()) {
  const azar = aleatorio(20261125);
  const estado = {cumplimientos: {}, escalamiento: {lider: 1, direccion: 3}, meta: .95, ajustes: {}};
  const disciplina = {};
  for (const n of new Set(CATALOGO.actividades.flatMap(a => a.responsables))) disciplina[n] = .8 + azar() * .17;
  for (const ej of ejecuciones(estado, inicioMes(hoy, 1 - MESES_HISTORIA), inicioMes(hoy), hoy)) {
    const responsable = ej.act.responsables[Math.floor(azar() * ej.act.responsables.length)];
    const mesesAtras = (hoy.getFullYear() - ej.vence.getFullYear()) * 12 + hoy.getMonth() - ej.vence.getMonth();
    const p = Math.min(.985, disciplina[responsable] + (MESES_HISTORIA - mesesAtras) * .012);
    const antiguedad = habilesEntre(ej.vence, hoy);
    let fecha = null;
    if (ej.estado === "Vencida") {
      const r = azar();
      if (r < p) fecha = sumarDiasHabiles(ej.inicio, Math.floor(azar() * Math.max(0, habilesEntre(ej.inicio, ej.vence))));
      else if (antiguedad > 15 || azar() < (antiguedad > 6 ? .88 : .55)) fecha = sumarDiasHabiles(ej.vence, 1 + Math.floor(azar() * Math.min(5, antiguedad)));
    } else if (iso(ej.inicio) <= iso(hoy) && !ej.cumplimiento && ej.estado !== "Vencida" && azar() < .35) {
      fecha = new Date(Math.max(ej.inicio, hoy - azar() * 3 * 864e5));
    }
    if (!fecha || iso(fecha) > iso(hoy)) continue;
    fecha.setHours(8 + Math.floor(azar() * 9), Math.floor(azar() * 60));
    if (fecha > hoy) fecha = new Date(hoy);
    const marca = {fecha: fecha.toISOString(), por: responsable, nota: notaDemo(ej.act, azar)};
    /* doble check: lo marcado en los últimos días hábiles espera la revisión de la líder; lo demás ya se aprobó */
    const lider = CATALOGO.lideres[ej.act.coordinacion];
    if (habilesEntre(fecha, hoy) <= 2 && azar() < .6) marca.porRevisar = true;
    else if (lider) marca.revision = {fecha: fecha.toISOString(), por: lider, nota: ""};
    estado.cumplimientos[ej.id] = marca;
  }
  estado.ausencias = ausenciasDemo(hoy);
  return estado;
}

/* dos ausencias de ejemplo alrededor de hoy para ver la reasignación en el calendario */
function ausenciasDemo(hoy) {
  const atras = new Date(hoy);
  while (habilesEntre(atras, hoy) < 2) atras.setDate(atras.getDate() - 1);
  const semana = sumarDiasHabiles(hoy, 5);
  return [
    {id: "demo-1", persona: "Daniela Manco", tipo: "Vacaciones", desde: iso(atras), hasta: iso(sumarDiasHabiles(hoy, 3)), por: "Demo"},
    {id: "demo-2", persona: "Isabel Vidales", tipo: "Permiso", desde: iso(semana), hasta: iso(sumarDiasHabiles(semana, 1)), por: "Demo"},
  ];
}
