/* Alertas: qué le llega a cada rol y a quién se notifica cada ejecución vencida según su nivel. */
"use strict";

/* nivel mínimo de escalamiento que le interesa a cada rol */
const NIVEL_ROL = {analista: 0, lider: 1, direccion: 2};

/* alertas del usuario: vencidas que alcanzaron su nivel; al analista además lo que vence hoy; a quien revisa, lo que espera su
   aprobación. Lo marcado que la líder no ha aprobado sigue escalando y le llega a la dirección como cualquier atraso */
function alertasDe(u) {
  const minimo = NIVEL_ROL[u.rol];
  const todas = ejecucionesVisibles();
  const revisar = todas.filter(e => leTocaRevisar(u, e)).sort((a, b) => b.atraso - a.atraso || a.vence - b.vence);
  const sinCumplir = e => e.estado === "Vencida" || (e.estado === "Por revisar" && e.atraso > 0 && !esAnalista(u) && !revisar.includes(e));
  const vencidas = todas.filter(e => sinCumplir(e) && NIVELES.indexOf(e.nivel) >= minimo).sort((a, b) => b.atraso - a.atraso);
  const hoy = esAnalista(u) ? todas.filter(e => e.estado === "Vence hoy") : [];
  return {vencidas, hoy, revisar, total: vencidas.length + hoy.length + revisar.length};
}

/* cadena de notificación: responsable, luego líder y dirección según el nivel alcanzado */
function destinatarios(ej) {
  const {para, copia} = destinatariosAlerta(ej);
  return [para.join(", "), ...copia];
}
