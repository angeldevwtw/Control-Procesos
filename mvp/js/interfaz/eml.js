/* Borrador de correo en formato .eml (MIME): texto, HTML y logo incrustado. Con X-Unsent Outlook lo abre listo para enviar. */
"use strict";

function base64Utf8(textoPlano) {
  const bytes = new TextEncoder().encode(textoPlano);
  let binario = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binario += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binario);
}
const enLineas = b64 => b64.replace(/.{1,76}/g, "$&\r\n").trimEnd();
const encabezadoUtf8 = t => `=?UTF-8?B?${base64Utf8(t)}?=`;

/* destino: {nombre, correo}; el nombre va tal cual si es ASCII y codificado si lleva tildes. Solo se aceptan destinos con correo:
   un nombre sin dirección Outlook lo toma como si fuera la dirección y el correo no sale. */
const nombreEml = n => /^[\x20-\x7e]*$/.test(n) ? `"${n.replace(/["\\]/g, "")}"` : encabezadoUtf8(n);
const direccionEml = d => `${nombreEml(d.nombre)} <${d.correo}>`;

function armarEml({para, copia, asunto, texto, html, imagenes = []}) {
  const mixto = "relacionado_" + Date.now().toString(36), alterno = "alterno_" + Date.now().toString(36);
  const lineas = [
    "X-Unsent: 1",
    para.length ? `To: ${para.map(direccionEml).join(", ")}` : null,
    copia.length ? `Cc: ${copia.map(direccionEml).join(", ")}` : null,
    `Subject: ${encabezadoUtf8(asunto)}`,
    "MIME-Version: 1.0",
    `Content-Type: multipart/related; boundary="${mixto}"; type="multipart/alternative"`,
    "",
    `--${mixto}`,
    `Content-Type: multipart/alternative; boundary="${alterno}"`,
    "",
    `--${alterno}`, "Content-Type: text/plain; charset=UTF-8", "Content-Transfer-Encoding: base64", "", enLineas(base64Utf8(texto)),
    `--${alterno}`, "Content-Type: text/html; charset=UTF-8", "Content-Transfer-Encoding: base64", "", enLineas(base64Utf8(html)),
    `--${alterno}--`,
    ...imagenes.flatMap(img => [
      `--${mixto}`, `Content-Type: ${img.tipo}; name="${img.archivo}"`, "Content-Transfer-Encoding: base64",
      `Content-ID: <${img.id}>`, `Content-Disposition: inline; filename="${img.archivo}"`, "", enLineas(img.base64)]),
    `--${mixto}--`, "",
  ];
  return lineas.filter(l => l !== null).join("\r\n");
}

const descargarEml = (nombreArchivo, contenido) => descargarArchivo(nombreArchivo, contenido, "message/rfc822");
