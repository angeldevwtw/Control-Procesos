/* Correo de alerta en la app: vista previa con el diseño final y borrador para Outlook (.eml con formato o mailto sin formato). */
"use strict";

const LIMITE_MAILTO = 1900;   // Windows corta los enlaces mailto cerca de 2.000 caracteres
const ID_LOGO = "logo-wtw@control-procesos";

/* ---------- salidas ---------- */
/* solo quienes tienen correo configurado; a los demás los agrega a mano el que envía (la vista previa avisa) */
const destinos = nombres => nombres.filter(correoDe).map(nombre => ({nombre, correo: correoDe(nombre)}));

function archivoEml(correo, c) {
  return armarEml({para: destinos(correo.para), copia: destinos(correo.copia), asunto: c.asunto, texto: textoPlano(c),
    html: htmlCorreo(c, `cid:${ID_LOGO}`), imagenes: [{id: ID_LOGO, archivo: "logo_wtw.png", tipo: "image/png", base64: LOGO_CORREO.png}]});
}

function enlaceMailto(correo, c) {
  const lista = nombres => nombres.filter(correoDe).map(n => encodeURIComponent(correoDe(n))).join(";");
  const armar = maximo => `mailto:${lista(correo.para)}?subject=${encodeURIComponent(c.asunto)}${correo.copia.length ? `&cc=${lista(correo.copia)}` : ""}&body=${encodeURIComponent(textoPlano(c, maximo))}`;
  for (let maximo = 60; maximo > 0; maximo -= 3) { const enlace = armar(maximo); if (enlace.length <= LIMITE_MAILTO) return enlace; }
  return armar(0);
}

const NOMBRE_ARCHIVO = {alerta: "Alerta", resumen: "Resumen de alertas", diario: "Reporte diario", directivo: "Reporte para directivos", escalamiento: "Actividades vencidas", reasignacion: "Tareas reasignadas"};
const nombreArchivo = c => `${NOMBRE_ARCHIVO[c.tipo]} - ${(c.subtitulo || "").replace(/[\\/:*?"<>|]/g, "")}.eml`;

/* ---------- vista previa ---------- */
const filaDestino = (rotulo, nombres) => el("div", {class: "correo-campo"}, el("span", {}, rotulo),
  el("div", {class: "destinos"}, nombres.map(n => el("span", {class: `destino${correoDe(n) ? "" : " sin"}`, title: correoDe(n) || "Sin correo configurado"},
    n, correoDe(n) ? el("small", {}, ` <${correoDe(n)}>`) : null))));

/* fila "Para" con los cargos que se pueden elegir; al cambiar se vuelve a armar la vista previa */
const filaElegible = (opciones, elegidos, alCambiar, cerrar) => el("div", {class: "correo-campo"}, el("span", {}, "Para"),
  el("div", {class: "destinos"}, opciones.map(n => el("button", {class: `destino elegible${elegidos.includes(n) ? " activo" : ""}`, "aria-pressed": String(elegidos.includes(n)),
    title: elegidos.includes(n) ? "Quitar de los destinatarios" : "Agregar a los destinatarios",
    onclick: () => { const nuevos = elegidos.includes(n) ? elegidos.filter(x => x !== n) : [...elegidos, n]; if (!nuevos.length) return aviso("Deja al menos un destinatario"); cerrar(); alCambiar(nuevos); }},
    elegidos.includes(n) ? icono("check", 2.5, 12) : icono("mas", 2.5, 12), n))));

const SUBTITULO_PREVIA = {alerta: "Así le llega la alerta a cada destinatario", resumen: "Así llega el resumen de tus alertas",
  diario: "Así llega el reporte diario de lo que no se ha logrado (sale solo cada día hábil)",
  directivo: "Así llega el reporte para directivos (sale solo: el mensual el primer día hábil del mes, el semanal cada lunes hábil)", escalamiento: "Informe para cargos altos: elige a quién va", reasignacion: "Aviso a quien recibe las tareas de la persona ausente"};

function vistaPreviaCorreo(correo, eleccion) {
  const c = contenidoDe(correo), faltan = sinCorreo(correo);
  const marco = el("iframe", {class: "correo-marco", title: "Vista previa del correo", srcdoc: htmlCorreo(c, `data:image/png;base64,${LOGO_CORREO.png}`)});
  marco.addEventListener("load", () => { marco.style.height = `${marco.contentDocument.documentElement.scrollHeight}px`; });
  const registrar = cerrar => {
    registrarAvisoCorreo(APP.estado, correo.ejecuciones, APP.usuario, correo.tipo, correo.para);
    if (correo.tipo === "reasignacion") registrarAvisoAusencia(APP.estado, correo.ausencia.id, correo.pase.a, APP.usuario);
    guardar(); cerrar(); refrescar();
  };

  let cerrarModal = () => {};
  const subtitulo = correo.periodo === "rango" ? "Reporte del periodo elegido: ábrelo en Outlook para enviarlo o copia el texto" : SUBTITULO_PREVIA[correo.tipo];
  cerrarModal = modal("Vista previa del correo", subtitulo,
    el("div", {class: "correo"},
      el("div", {class: "correo-enc"},
        eleccion ? filaElegible(eleccion.opciones, correo.para, eleccion.alCambiar, () => cerrarModal()) : filaDestino("Para", correo.para),
        correo.copia.length ? filaDestino("CC", correo.copia) : null,
        el("div", {class: "correo-campo"}, el("span", {}, "Asunto"), el("b", {}, c.asunto))),
      el("div", {class: "correo-lienzo"}, marco),
      faltan.length ? el("div", {class: "aviso-linea alerta"}, icono("alerta", 2, 16),
        `Sin correo configurado: ${faltan.join(", ")}. No quedan en el borrador: agrégalos en Outlook antes de enviar${puede(APP.usuario, "usuarios") ? " o define su correo en Configuración → Equipo" : ""}.`) : null,
      el("p", {class: "nota"}, "Abrir en Outlook descarga el borrador con este diseño; ábrelo desde las descargas del navegador, revísalo y envíalo. Queda registrado en la trazabilidad que se preparó el aviso.")),
    cerrar => [
      el("button", {class: "boton texto", title: "Abre un borrador de solo texto, sin diseño", onclick: () => { location.href = enlaceMailto(correo, c); registrar(cerrar); aviso("Borrador sin formato abierto"); }}, "Sin formato"),
      el("button", {class: "boton", onclick: () => navigator.clipboard?.writeText(`Asunto: ${c.asunto}\n\n${textoPlano(c)}`).then(() => aviso("Texto del correo copiado"), () => aviso("No se pudo copiar el texto"))}, "Copiar texto"),
      el("button", {class: "boton primario", onclick: () => { descargarEml(nombreArchivo(c), archivoEml(correo, c)); registrar(cerrar); aviso("Borrador descargado: ábrelo y se carga en Outlook listo para enviar"); }},
        icono("correo", 2, 16), "Abrir en Outlook")]);
}

/* informe manual de lo vencido para los cargos altos (líder → dirección, analista → líder) */
function enviarACargosAltos(vencidas, elegidos) {
  const u = APP.usuario, {opciones, elegidos: porDefecto} = cargosAltos(u, vencidas);
  vistaPreviaCorreo(correoEscalamiento(u, vencidas, elegidos || porDefecto), {opciones, alCambiar: nuevos => enviarACargosAltos(vencidas, nuevos)});
}

const botonCorreo = (ej, texto = "Avisar") => el("button", {class: "boton chico", title: "Preparar el correo de esta alerta",
  onclick: e => { e.stopPropagation(); vistaPreviaCorreo(correoAlerta(ej)); }}, icono("correo", 2, 14), texto);
