/* Iconos en SVG (trazo de 24 px) usados en menús, botones y chips. */
"use strict";

const RUTAS = {
  inicio: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  procesos: '<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="3.5" cy="6" r="1"/><circle cx="3.5" cy="12" r="1"/><circle cx="3.5" cy="18" r="1"/>',
  tareas: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/><path d="m9 15 2 2 4-4"/>',
  campana: '<path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  reportes: '<path d="M3 3v18h18"/><path d="M7 15v2M11 11v6M15 7v10M19 12v5"/>',
  config: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  buscar: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
  bajar: '<path d="M12 3v12m0 0-4-4m4 4 4-4M4 19h16"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  cerrar: '<path d="M18 6 6 18M6 6l12 12"/>',
  derecha: '<path d="m9 18 6-6-6-6"/>',
  abajo: '<path d="m6 9 6 6 6-6"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  alerta: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
  ok: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  subir: '<path d="m18 15-6-6-6 6"/>',
  usuarios: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  salir: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  filtro: '<path d="M3 5h18l-7 8v6l-4 2v-8z"/>',
  correo: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
  escalar: '<path d="M12 19V5M5 12l7-7 7 7"/>',
  chispa: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
  enviar: '<path d="M12 19V5M5 12l7-7 7 7"/>',
  nuevo: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 1 1 3 3L7 19l-4 1 1-4z"/>',
  ayuda: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.2a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .8-1 1.5v.5M12 16.8h.01"/>',
  sol: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  luna: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  calendario: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
};
/* mascota del asistente: robotcito con antena, pantalla y ojos que parpadean (colores en asistente.css) */
const mascota = (tam = 24) => el("span", {class: "mascota", "aria-hidden": "true",
  html: `<svg viewBox="0 0 32 32" width="${tam}" height="${tam}">
    <path class="m-antena" d="M16 9V5.5" stroke-width="1.8" stroke-linecap="round"/>
    <circle class="m-luz" cx="16" cy="4.2" r="2.2"/>
    <rect class="m-cabeza" x="2.6" y="15" width="3" height="7" rx="1.5"/><rect class="m-cabeza" x="26.4" y="15" width="3" height="7" rx="1.5"/>
    <rect class="m-cabeza" x="4.5" y="8.5" width="23" height="20" rx="8"/>
    <rect class="m-pantalla" x="8" y="12.5" width="16" height="12" rx="5"/>
    <ellipse class="m-ojo" cx="12.8" cy="17.6" rx="1.6" ry="2.1"/><ellipse class="m-ojo" cx="19.2" cy="17.6" rx="1.6" ry="2.1"/>
    <path class="m-boca" d="M14 21.2q2 1.5 4 0" fill="none" stroke-width="1.4" stroke-linecap="round"/>
    <circle class="m-mejilla" cx="10.6" cy="21" r="1"/><circle class="m-mejilla" cx="21.4" cy="21" r="1"/>
  </svg>`});
const icono = (nombre, ancho = 2, tam = 18) => el("span", {class: "ico-svg", "aria-hidden": "true",
  html: `<svg viewBox="0 0 24 24" width="${tam}" height="${tam}" fill="none" stroke="currentColor" stroke-width="${ancho}" stroke-linecap="round" stroke-linejoin="round">${RUTAS[nombre]}</svg>`});
