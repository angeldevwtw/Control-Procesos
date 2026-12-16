/* Plantilla HTML de los correos (estilo WTW). Hecha con tablas y estilos en línea porque Outlook de escritorio no admite CSS moderno. */
"use strict";

const CORREO_COLOR = {
  marca: "#521380", serie: "#742CA5", suave: "#f6f0fa", fondo: "#f4f4f6", borde: "#e4e4ea", linea: "#efeff3",
  texto: "#1c1c21", texto2: "#5c5c66", texto3: "#8b8b96",
};
const CORREO_TONO = {
  mal: {texto: "#c21f4f", fondo: "#fbedf1", barra: "#d23a5f"},
  alerta: {texto: "#9a5b00", fondo: "#fdf3e2", barra: "#e3a21a"},
  neutro: {texto: "#5c5c66", fondo: "#f0f0f3", barra: "#9a9aa6"},
  info: {texto: "#2f5fa8", fondo: "#eaf1fb", barra: "#4a7fd0"},
  bien: {texto: "#1d7a4f", fondo: "#e8f5ee", barra: "#1f9d63"},
};
const FUENTE = "'Segoe UI', Arial, Helvetica, sans-serif";

const esc = t => String(t ?? "").replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"}[c]));
const tabla = (contenido, estilo = "") => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;${estilo}">${contenido}</table>`;
const texto = (t, {tam = 14, color = CORREO_COLOR.texto, peso = 400, alto = 1.5, extra = ""} = {}) =>
  `font-family:${FUENTE};font-size:${tam}px;line-height:${alto};color:${color};font-weight:${peso};${extra}`;

function pastilla(etiqueta) {
  const t = CORREO_TONO[etiqueta.tono];
  return `<span style="display:inline-block;padding:4px 12px;border-radius:999px;background:${t.fondo};${texto(0, {tam: 12, color: t.texto, peso: 600, alto: 1.4})}">${etiqueta.flecha ? "&#8593;&nbsp;" : ""}${esc(etiqueta.texto)}</span>`;
}

function bloqueDetalles(detalles) {
  return tabla(detalles.map(([nombre, valor, tono]) => `<tr>
    <td width="150" valign="top" style="padding:9px 0;border-bottom:1px solid ${CORREO_COLOR.linea};${texto(0, {tam: 13, color: CORREO_COLOR.texto3})}">${esc(nombre)}</td>
    <td valign="top" style="padding:9px 0;border-bottom:1px solid ${CORREO_COLOR.linea};${texto(0, {tam: 14, color: tono ? CORREO_TONO[tono].texto : CORREO_COLOR.texto, peso: tono ? 700 : 400})}">${esc(valor)}</td>
  </tr>`).join(""));
}

function bloqueEscalamiento(pasos) {
  const celda = (p, i) => {
    const t = CORREO_TONO[p.tono];
    return `<td width="33%" valign="top" style="padding:0 ${i === 0 ? "8px 0 0" : i === pasos.length - 1 ? "0 0 8px" : "4px"};">
      <div style="height:4px;line-height:4px;font-size:0;background:${p.alcanzado ? t.barra : CORREO_COLOR.borde};">&nbsp;</div>
      <div style="padding-top:8px;${texto(0, {tam: 13, color: p.alcanzado ? CORREO_COLOR.texto : CORREO_COLOR.texto3, peso: 600})}">${esc(p.nivel)}</div>
      <div style="${texto(0, {tam: 12, color: CORREO_COLOR.texto3, alto: 1.4})}">${esc(p.detalle)}</div></td>`;
  };
  return `<div style="padding-bottom:10px;${texto(0, {tam: 12, color: CORREO_COLOR.texto3, peso: 600, extra: "text-transform:uppercase;letter-spacing:.5px;"})}">Escalamiento</div>`
    + tabla(`<tr>${pasos.map(celda).join("")}</tr>`);
}

function bloqueConteos(conteos) {
  return tabla(`<tr>${conteos.map((c, i) => {
    const t = CORREO_TONO[c.tono];
    return `<td width="${Math.floor(100 / conteos.length)}%" style="padding:${conteos.length === 1 ? "0" : i === 0 ? "0 8px 0 0" : i === conteos.length - 1 ? "0 0 0 8px" : "0 4px"};"><div style="background:${c.n ? t.fondo : CORREO_COLOR.fondo};padding:12px 14px;">
      <div style="${texto(0, {tam: 24, color: c.n ? t.texto : CORREO_COLOR.texto3, peso: 700, alto: 1.1})}">${c.n}</div>
      <div style="${texto(0, {tam: 12, color: CORREO_COLOR.texto2})}">${esc(c.nivel)}</div></div></td>`;
  }).join("")}</tr>`);
}

function bloqueGrupos(grupos) {
  return grupos.map(g => {
    const t = CORREO_TONO[g.tono];
    const filas = g.filas.map(f => `<tr>
      <td valign="top" style="padding:10px 10px 10px 0;border-bottom:1px solid ${CORREO_COLOR.linea};">
        <div style="${texto(0, {tam: 13, peso: 600})}">${esc(f.titulo)}</div>
        <div style="${texto(0, {tam: 12, color: CORREO_COLOR.texto3, alto: 1.4})}">${esc(f.responsable)} · ${esc(f.verbo || "vencía")} ${esc(f.vence)}</div></td>
      <td valign="top" align="right" style="padding:10px 0;border-bottom:1px solid ${CORREO_COLOR.linea};white-space:nowrap;${texto(0, {tam: 13, color: t.texto, peso: 700})}">${esc(f.atraso)}</td>
    </tr>`).join("");
    return `<div style="padding:18px 0 4px;${texto(0, {tam: 12, color: t.texto, peso: 700, extra: "text-transform:uppercase;letter-spacing:.5px;"})}">${esc(g.nivel)} · ${g.filas.length}</div>${tabla(filas)}`;
  }).join("");
}

function bloqueTareas(tareas) {
  const filas = tareas.map(t => `<tr>
    <td valign="top" style="padding:10px 10px 10px 0;border-bottom:1px solid ${CORREO_COLOR.linea};">
      <div style="${texto(0, {tam: 13, peso: 600})}">${esc(t.titulo)}</div>
      <div style="${texto(0, {tam: 12, color: CORREO_COLOR.texto2, alto: 1.4})}">${esc(t.detalle)}</div></td>
    <td valign="top" align="right" width="170" style="padding:10px 0;border-bottom:1px solid ${CORREO_COLOR.linea};${texto(0, {tam: 12, color: CORREO_TONO.alerta.texto, peso: 600, alto: 1.4})}">${esc(t.fechas)}</td>
  </tr>`).join("");
  return `<div style="padding:18px 0 4px;${texto(0, {tam: 12, color: CORREO_COLOR.texto3, peso: 700, extra: "text-transform:uppercase;letter-spacing:.5px;"})}">Actividades a tu cargo · ${tareas.length}</div>${tabla(filas)}`;
}

/* correo completo; logoSrc es "cid:..." en el archivo .eml y un data URI en la vista previa.
   automatico: lo envía el servidor desde un remitente que nadie lee, así que el pie pide no responder */
const NO_RESPONDER = "Este es un correo automático: por favor no lo respondas. Para cualquier duda, escribe a tu líder o a la dirección.";
/* dirección pública de la herramienta (sin VPN): el botón de los correos automáticos lleva ahí */
const URL_CONTROL = "https://affinityconnect-presales.com/ControlProcesos/";

const botonAbrir = () => `<tr><td style="padding:0 36px 28px;"><table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;"><tr>
  <td bgcolor="${CORREO_COLOR.marca}" style="background:${CORREO_COLOR.marca};border-radius:6px;"><a href="${URL_CONTROL}" style="display:inline-block;padding:11px 22px;${texto(0, {tam: 14, color: "#ffffff", peso: 600})}text-decoration:none;">Abrir Control de Procesos</a></td>
</tr></table></td></tr>`;

function htmlCorreo(c, logoSrc, {automatico = false} = {}) {
  const cuerpo = c.tipo === "alerta"
    ? `<tr><td style="padding:4px 36px 8px;">${bloqueDetalles(c.detalles)}</td></tr>
       <tr><td style="padding:20px 36px 8px;">${bloqueEscalamiento(c.escalamiento)}</td></tr>`
    : c.tipo === "reasignacion"
    ? `<tr><td style="padding:4px 36px 8px;">${bloqueDetalles(c.detalles)}</td></tr>
       <tr><td style="padding:0 36px 8px;">${bloqueTareas(c.tareas)}</td></tr>`
    : c.tipo === "directivo" ? cuerpoDirectivo(c)
    : `<tr><td style="padding:4px 36px 4px;">${bloqueConteos(c.conteos)}</td></tr>
       <tr><td style="padding:0 36px 8px;">${bloqueGrupos(c.grupos)}</td></tr>`;
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(c.asunto)}</title></head>
<body style="margin:0;padding:0;background:${CORREO_COLOR.fondo};">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">${esc(c.preencabezado)}</div>
${tabla(`<tr><td align="center" style="padding:28px 12px;">
<table role="presentation" width="640" cellpadding="0" cellspacing="0" border="0" style="width:640px;max-width:640px;border-collapse:collapse;background:#ffffff;border:1px solid ${CORREO_COLOR.borde};">
  <tr><td style="height:5px;line-height:5px;font-size:0;background:${CORREO_COLOR.marca};">&nbsp;</td></tr>
  <tr><td style="padding:14px 36px 10px 24px;border-bottom:1px solid ${CORREO_COLOR.linea};">${tabla(`<tr>
    <td valign="middle"><img src="${logoSrc}" width="${LOGO_CORREO.ancho}" height="${LOGO_CORREO.alto}" alt="WTW" style="display:block;border:0;outline:none;"></td>
    <td valign="middle" align="right" style="${texto(0, {tam: 12, color: CORREO_COLOR.texto3, alto: 1.4})}"><b style="color:${CORREO_COLOR.marca};">Control de Procesos</b><br>Seguros de empleados</td></tr>`)}</td></tr>
  <tr><td style="padding:28px 36px 6px;">
    ${pastilla(c.etiqueta)}
    <h1 style="margin:14px 0 6px;${texto(0, {tam: 22, peso: 700, alto: 1.3})}">${esc(c.titulo)}</h1>
    ${c.subtitulo ? `<div style="${texto(0, {tam: 13, color: CORREO_COLOR.texto3})}">${esc(c.subtitulo)}</div>` : ""}
    <p style="margin:18px 0 4px;${texto(0)}">${esc(c.saludo)}</p>
    <p style="margin:0 0 14px;${texto(0, {color: CORREO_COLOR.texto2})}">${esc(c.intro)}</p></td></tr>
  ${cuerpo}
  <tr><td style="padding:18px 36px ${automatico ? 20 : 30}px;">${tabla(`<tr><td style="background:${CORREO_COLOR.suave};border-left:4px solid ${CORREO_COLOR.serie};padding:14px 16px;${texto(0, {tam: 13, color: CORREO_COLOR.texto})}">${esc(c.cierre)}</td></tr>`)}</td></tr>
  ${automatico ? botonAbrir() : ""}
  <tr><td style="padding:16px 36px;background:#fafafb;border-top:1px solid ${CORREO_COLOR.linea};${texto(0, {tam: 11, color: CORREO_COLOR.texto3, alto: 1.5})}">
    Mensaje preparado desde <b>Control de Procesos Empleados</b> · ${Object.keys(CATALOGO.lideres).length > 1 ? "Coordinaciones" : "Coordinación"} ${Object.keys(CATALOGO.lideres).join(" y ")}.<br>Las alertas escalan al líder y a la dirección según los días hábiles de atraso.${automatico ? `<br><b>${NO_RESPONDER}</b>` : ""}</td></tr>
</table></td></tr>`, `background:${CORREO_COLOR.fondo};`)}
</body></html>`;
}
