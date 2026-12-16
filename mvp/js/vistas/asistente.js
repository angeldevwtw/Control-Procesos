/* Asistente: botón flotante y panel de chat. Vive fuera de #app para que el refresco de la app no borre la conversación. */
"use strict";

/* modo: conversar, redactar o analizar, cada uno con su propia conversación;
   grafica: la que se abrió con Preguntar, que acompaña las preguntas hasta quitarla */
const conversacionesVacias = () => Object.fromEntries(Object.keys(MODOS_ASISTENTE).map(m => [m, []]));
const CHAT = {abierto: false, conversaciones: conversacionesVacias(), escribiendo: null, usuario: null, modo: "conversar", grafica: null, graficaUsada: false,
  get mensajes() { return this.conversaciones[this.modo]; }};

/* lo que ve el asistente: la conversación del modo y, antes de una pregunta que vino de otro modo, lo que la originó */
const historialDe = mensajes => mensajes.flatMap(m => [...(m.contexto || []), m]);

/* "Redáctalo para mi líder" desde Analizar: la última pregunta y respuesta del modo de origen van como contexto, sin mezclar las conversaciones */
function contextoDe(origen) {
  const i = origen.findLastIndex(m => m.rol === "asistente" && m.estado === "listo" && m.texto);
  return i < 0 ? [] : origen.slice(Math.max(0, i - 1), i + 1).map(({rol, texto, intencion, estado}) => ({rol, texto, intencion, estado}));
}

/* ---------- texto con formato mínimo: **negrita**, *cursiva*, listas, citas y párrafos ---------- */
function enLinea(texto) {
  return texto.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g).filter(Boolean).map(p =>
    p.startsWith("**") && p.endsWith("**") && p.length > 4 ? el("strong", {}, p.slice(2, -2))
      : p.startsWith("*") && p.endsWith("*") && p.length > 2 ? el("em", {}, p.slice(1, -1)) : p);
}

/* una cita son las líneas seguidas que empiezan con ">": va en un solo recuadro con su propio formato
   (párrafos, listas); una línea con solo ">" separa párrafos dentro de la cita */
const esCita = linea => /^\s*>/.test(linea);
const sinMarcaCita = linea => linea.replace(/^\s*> ?/, "");

function formatoMensaje(texto) {
  const bloques = [], lineas = texto.split("\n");
  for (let i = 0; i < lineas.length; i++) {
    const linea = lineas[i];
    if (esCita(linea)) {
      const cita = [];
      while (i < lineas.length && esCita(lineas[i])) cita.push(sinMarcaCita(lineas[i++]));
      i--;
      bloques.push(el("blockquote", {}, formatoMensaje(cita.join("\n"))));
      continue;
    }
    const vineta = linea.match(/^\s*[-*] (.*)/), numero = linea.match(/^\s*\d+\. (.*)/);
    const tipo = vineta ? "ul" : numero ? "ol" : linea.trim() ? "p" : null;
    if (!tipo) { bloques.push(null); continue; }
    const contenido = enLinea((vineta || numero)?.[1] ?? linea);
    const ultimo = bloques[bloques.length - 1];
    if ((tipo === "ul" || tipo === "ol") && ultimo?.tagName === tipo.toUpperCase()) ultimo.append(el("li", {}, contenido));
    else bloques.push(tipo === "ul" || tipo === "ol" ? el(tipo, {}, el("li", {}, contenido)) : el(tipo, {}, contenido));
  }
  return bloques.filter(Boolean);
}

/* Copiar: si la respuesta trae un borrador en cita, solo el borrador (sin la nota de revisar); sin asteriscos ni ">" */
function textoParaCopiar(texto) {
  const lineas = texto.split("\n"), cita = lineas.filter(esCita);
  return (cita.length ? cita.map(sinMarcaCita) : lineas).join("\n").replace(/\*\*?/g, "").replace(/\n{3,}/g, "\n\n").trim();
}

/* ---------- piezas ---------- */
const lanzador = el("button", {class: "chat-lanzador", "aria-label": "Abrir el asistente", onclick: () => alternarChat(true)},
  mascota(28), el("span", {}, "Asistente"));
const modoNodo = el("small");
const historialNodo = el("div", {class: "chat-historial", "aria-live": "polite"});
const entrada = el("textarea", {rows: 1, placeholder: "Pregunta sobre tus procesos…", "aria-label": "Mensaje para el asistente",
  oninput: () => ajustarEntrada(), onkeydown: e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); enviarPregunta(entrada.value); } }});
const botonEnviar = el("button", {class: "chat-enviar", "aria-label": "Enviar", onclick: () => CHAT.escribiendo ? detenerRespuesta() : enviarPregunta(entrada.value)});
const modosNodo = el("div", {class: "chat-modos", role: "group", "aria-label": "Modo del asistente"});
const adjuntoNodo = el("div", {class: "chat-adjunto-zona"});
const panelChat = el("section", {class: "chat-panel", role: "dialog", "aria-label": "Asistente", hidden: true},
  el("header", {class: "chat-enc"},
    el("span", {class: "chat-avatar"}, mascota(26)),
    el("div", {}, el("b", {}, "Asistente"), modoNodo),
    el("button", {class: "icono-boton", title: "Nueva conversación en este modo", "aria-label": "Nueva conversación en este modo", onclick: () => nuevaConversacion()}, icono("nuevo")),
    el("button", {class: "icono-boton", title: "Minimizar (la conversación se mantiene)", "aria-label": "Minimizar el asistente", onclick: () => alternarChat(false)}, icono("abajo"))),
  modosNodo,
  historialNodo,
  el("div", {class: "chat-pie"}, adjuntoNodo, el("div", {class: "chat-caja"}, entrada, botonEnviar),
    el("small", {}, "Responde solo con lo que tú puedes ver. Verifica las cifras antes de reenviarlas.")));
document.body.append(lanzador, panelChat);
document.addEventListener("keydown", e => { if (e.key === "Escape" && CHAT.abierto && !document.querySelector(".velo")) alternarChat(false); });
/* clic fuera del panel: se minimiza y la conversación sigue (si está escribiendo, termina por detrás).
   Se decide al presionar, antes de que algún botón del chat cambie la pantalla; composedPath guarda la ruta original */
document.addEventListener("pointerdown", e => {
  if (!CHAT.abierto || document.querySelector(".velo")) return;
  const ruta = e.composedPath();
  if (!ruta.includes(panelChat) && !ruta.includes(lanzador)) alternarChat(false);
}, true);

function ajustarEntrada() {
  entrada.style.height = "auto";
  entrada.style.height = `${Math.min(entrada.scrollHeight, 140)}px`;
  pintarBotonEnviar();
}

function pintarBotonEnviar() {
  const detener = Boolean(CHAT.escribiendo);
  botonEnviar.replaceChildren(detener ? el("span", {class: "chat-detener"}) : icono("enviar", 2.2, 16));
  botonEnviar.setAttribute("aria-label", detener ? "Detener" : "Enviar");
  botonEnviar.disabled = !detener && !entrada.value.trim();
}

/* ---------- conversación ---------- */
const pegadoAbajo = () => historialNodo.scrollHeight - historialNodo.scrollTop - historialNodo.clientHeight < 60;
const bajar = () => { historialNodo.scrollTop = historialNodo.scrollHeight; };

function ejecutarAccion(a) {
  alternarChat(false);
  if (a.actividad) abrirTrazabilidad(a.actividad);
  else irA(a.vista);
}

/* mientras se escribe, el formato a medio llegar se completa o se oculta para que no se vean asteriscos ni viñetas sueltas */
function textoParcial(t) {
  let parcial = t.replace(/\n(-|\d+\.?|>)?\s*$/, "");
  if ((parcial.match(/\*\*/g) || []).length % 2) parcial += "**";
  if ((parcial.replace(/\*\*/g, "").match(/\*/g) || []).length % 2) parcial += "*";
  return parcial;
}

function contenidoTexto(m) {
  const partes = m.aviso ? [el("p", {class: "chat-nota error"}, m.aviso)] : [];
  const visible = m.texto.slice(0, m.visible ?? m.texto.length);
  if (!visible && m.estado === "escribiendo") return [...partes, el("span", {class: "chat-pensando", "aria-label": "Pensando"}, el("i"), el("i"), el("i"),
    m.consultando ? el("span", {}, `${m.consultando}…`) : null)];
  partes.push(...formatoMensaje(m.estado === "escribiendo" ? textoParcial(visible) : visible));
  if (m.estado === "escribiendo") {
    const ultimo = partes[partes.length - 1];
    (ultimo?.matches?.("ul, ol") ? ultimo.lastElementChild : ultimo)?.append(el("span", {class: "chat-cursor"}));
  }
  if (m.estado === "listo" && m.advertencia) partes.push(el("p", {class: "chat-advertencia"}, icono("alerta", 2, 14), m.advertencia));
  if (m.estado === "detenido") partes.push(el("p", {class: "chat-nota"}, "Respuesta detenida."));
  if (m.estado === "error") partes.push(el("p", {class: "chat-nota error"}, m.error));
  return partes;
}

const contenidoPie = m => m.estado !== "listo" ? [] : [
  m.acciones?.length ? el("div", {class: "chat-acciones"}, m.acciones.map(a => el("button", {class: "boton chico", onclick: () => ejecutarAccion(a)}, a.texto, icono("derecha", 2, 13)))) : null,
  el("div", {class: "chat-meta"}, el("button", {class: "chat-copiar", onclick: e => copiarTexto(m.texto, e.currentTarget)}, "Copiar"),
    m.modo && m.modo !== "conversar" ? el("span", {title: "Modo en que respondió"}, MODOS_ASISTENTE[m.modo].nombre) : null,
    m.modelo ? el("span", {title: "Modelo que respondió"}, m.modelo) : null)].filter(Boolean);

/* el mensaje se arma una vez; mientras se escribe solo se cambia su texto. La animación de entrada es solo para mensajes nuevos */
function nodoMensaje(m) {
  const clase = `chat-msg ${m.rol}${m.nuevo ? " entra" : ""}`;
  m.nuevo = false;
  if (m.rol === "usuario") return el("div", {class: clase}, el("div", {class: "chat-pregunta"},
    m.origen ? el("small", {class: "chat-origen"}, `Sobre la última respuesta de ${MODOS_ASISTENTE[m.origen].nombre}`) : null,
    el("div", {class: "chat-burbuja"}, m.texto)));
  m.nodoTexto = el("div", {class: "chat-texto"}, contenidoTexto(m));
  m.nodoPie = el("div", {class: "chat-pie-msg"}, contenidoPie(m));
  return el("div", {class: clase}, el("span", {class: "chat-avatar chico"}, mascota(20)), el("div", {class: "chat-cuerpo"}, m.nodoTexto, m.nodoPie));
}

function actualizarRespuesta(m) {
  const abajo = pegadoAbajo();
  m.nodoTexto?.replaceChildren(...contenidoTexto(m));
  m.nodoPie?.replaceChildren(...contenidoPie(m));
  if (abajo) bajar();
}

/* velocidad de escritura en letras por segundo: la base, cuánto acelera por cada letra pendiente y el tope */
const ESCRITURA = {base: 42, porPendiente: 0.5, tope: 150};

/* escritura pareja: lo recibido espera en m.texto y se revela según el tiempo (igual en cualquier pantalla);
   si se acumula texto, acelera un poco hasta el tope para no quedarse muy atrás */
/* con la pestaña oculta (otra pestaña o ventana minimizada) el navegador no da cuadros de animación:
   se sigue con un temporizador y el texto se completa de una vez, porque nadie está mirando */
const siguienteCuadro = cb => document.hidden ? setTimeout(() => cb(performance.now()), 100) : requestAnimationFrame(cb);

function revelar(m) {
  if (m.revelando) return;
  m.revelando = true;
  let anterior = null, reserva = 0;
  const paso = ahora => {
    const segundos = anterior == null ? 0 : Math.min(0.1, (ahora - anterior) / 1000);
    anterior = ahora;
    const falta = m.texto.length - m.visible;
    reserva += segundos * Math.min(ESCRITURA.tope, ESCRITURA.base + falta * ESCRITURA.porPendiente);
    const letras = document.hidden ? falta : Math.min(falta, Math.floor(reserva));
    if (letras > 0) { m.visible += letras; reserva = Math.max(0, reserva - letras); actualizarRespuesta(m); }
    if (m.visible < m.texto.length) siguienteCuadro(paso); else m.revelando = false;
  };
  siguienteCuadro(paso);
}

/* espera a que lo recibido termine de mostrarse; al detener, se corta donde iba */
const terminarDeEscribir = (m, senal) => new Promise(listo => {
  const revisar = () => {
    if (senal.aborted) m.texto = m.texto.slice(0, m.visible);
    else if (document.hidden) m.visible = m.texto.length;   /* un cuadro pedido antes de ocultarse no llega hasta volver */
    if (m.visible >= m.texto.length) listo(); else siguienteCuadro(revisar);
  };
  revisar();
});

/* una sugerencia es un texto o {texto, modo}: la que trae modo lo cambia antes de preguntar */
const botonSugerencia = s => typeof s === "string" ? el("button", {onclick: () => enviarPregunta(s)}, s)
  : el("button", {onclick: () => enviarPregunta(s.texto, s.modo)}, s.texto);

function estadoVacio(u) {
  return el("div", {class: "chat-vacio"},
    el("span", {class: "chat-avatar grande"}, mascota(40)),
    el("h3", {}, `Hola, ${u.nombre.split(" ")[0]}`),
    el("p", {}, CHAT.grafica ? `Pregúntame sobre la gráfica "${CHAT.grafica.titulo}": la tengo con sus cifras y su análisis.` : MODOS_ASISTENTE[CHAT.modo].descripcion),
    el("div", {class: "chat-sugerencias"}, sugerenciasAsistente(u, CHAT.modo, CHAT.grafica).map(botonSugerencia)));
}

function cambiarModo(modo) {
  CHAT.modo = modo;
  pintarChat();
  entrada.focus();
}

/* la gráfica abierta con Preguntar: se ve sobre la caja de texto y se quita con la x; si ya había conversación, sus sugerencias van ahí */
function pintarAdjunto() {
  const g = CHAT.grafica;
  adjuntoNodo.replaceChildren(...(!g ? [] : [
    el("div", {class: "chat-adjunto"}, icono("reportes", 2, 14), el("span", {class: "chat-adjunto-texto", title: g.titulo}, "Gráfica: ", el("b", {}, g.titulo)),
      el("button", {class: "icono-boton", title: "Dejar de preguntar sobre esta gráfica", "aria-label": "Quitar la gráfica", onclick: () => quitarGrafica()}, icono("cerrar", 2.2, 13))),
    CHAT.mensajes.length && !CHAT.graficaUsada ? el("div", {class: "chat-sugerencias fila"}, sugerenciasAsistente(APP.usuario, CHAT.modo, g).map(botonSugerencia)) : null].filter(Boolean)));
}

function quitarGrafica() {
  CHAT.grafica = null;
  pintarChat();
  entrada.focus();
}

/* botón Preguntar de las gráficas (graficos.js): abre el chat en Analizar con los datos de esa gráfica, sin llamar al modelo todavía */
function preguntarSobreGrafico(grafica) {
  CHAT.grafica = grafica;
  CHAT.graficaUsada = false;
  CHAT.modo = "analizar";
  alternarChat(true);
}

function pintarChat() {
  modoNodo.textContent = nombreModo();
  modosNodo.replaceChildren(segmento(Object.entries(MODOS_ASISTENTE).map(([k, m]) => [k, m.nombre]), CHAT.modo, cambiarModo));
  entrada.placeholder = CHAT.grafica ? "Pregunta sobre esta gráfica…" : MODOS_ASISTENTE[CHAT.modo].placeholder;
  pintarAdjunto();
  const abajo = pegadoAbajo();
  historialNodo.replaceChildren(...(CHAT.mensajes.length ? CHAT.mensajes.map(nodoMensaje) : [estadoVacio(APP.usuario)]));
  if (abajo) bajar();
  pintarBotonEnviar();
}

async function enviarPregunta(texto, modo) {
  const pregunta = texto.trim();
  if (!pregunta || CHAT.escribiendo) return;
  const origen = modo && modo !== CHAT.modo ? CHAT.modo : null, contexto = origen ? contextoDe(CHAT.mensajes) : [];
  if (modo) CHAT.modo = modo;
  entrada.value = "";
  const historial = historialDe(CHAT.mensajes), ctx = {modo: CHAT.modo, grafica: CHAT.grafica};
  CHAT.graficaUsada = Boolean(CHAT.grafica);
  const respuesta = {rol: "asistente", texto: "", visible: 0, estado: "escribiendo", nuevo: true, modo: CHAT.modo};
  const enviada = {rol: "usuario", texto: pregunta, nuevo: true};
  if (contexto.length) Object.assign(enviada, {origen, contexto});
  CHAT.mensajes.push(enviada, respuesta);
  const control = CHAT.escribiendo = new AbortController();
  control.respuesta = respuesta;
  ajustarEntrada();
  pintarChat();
  bajar();
  try {
    for await (const parte of responderAsistente(pregunta, [...historial, ...contexto], APP.usuario, control.signal, ctx)) {
      if (parte.fin) { respuesta.acciones = parte.acciones; respuesta.intencion = parte.intencion; respuesta.advertencia = parte.advertencia; break; }
      if (parte.modelo) respuesta.modelo = parte.modelo;
      if (parte.estado) { respuesta.consultando = parte.estado; actualizarRespuesta(respuesta); }
      if (parte.aviso) { respuesta.aviso = parte.aviso; respuesta.texto = ""; respuesta.visible = 0; actualizarRespuesta(respuesta); }
      if (parte.texto) { respuesta.texto += parte.texto; revelar(respuesta); }
    }
    await terminarDeEscribir(respuesta, control.signal);
    respuesta.estado = control.signal.aborted ? "detenido" : "listo";
  } catch (e) {
    respuesta.texto = respuesta.texto.slice(0, respuesta.visible);
    respuesta.estado = e.name === "AbortError" ? "detenido" : "error";
    respuesta.error = e.message;
  }
  respuesta.visible = respuesta.texto.length;
  CHAT.escribiendo = null;
  if (!CHAT.abierto) CHAT.sinLeer = true;
  actualizarRespuesta(respuesta);
  pintarBotonEnviar();
  pintarLanzador();
  if (CHAT.abierto) entrada.focus();
}

const detenerRespuesta = () => CHAT.escribiendo?.abort();

/* empieza de nuevo solo la conversación del modo en que se está */
function nuevaConversacion() {
  if (CHAT.mensajes.includes(CHAT.escribiendo?.respuesta)) detenerRespuesta();
  CHAT.conversaciones[CHAT.modo] = [];
  CHAT.grafica = null;
  pintarChat();
  entrada.focus();
}

function copiarTexto(texto, boton) {
  navigator.clipboard?.writeText(textoParaCopiar(texto)).then(() => { boton.textContent = "Copiado"; setTimeout(() => { boton.textContent = "Copiar"; }, 1500); }, () => {});
}

/* minimizado, el botón avisa si el asistente sigue escribiendo o si llegó una respuesta que no se ha visto */
function pintarLanzador() {
  lanzador.hidden = CHAT.abierto || !APP.usuario;
  lanzador.classList.toggle("escribiendo", Boolean(CHAT.escribiendo));
  panelChat.classList.toggle("escribiendo", Boolean(CHAT.escribiendo));
  lanzador.classList.toggle("sin-leer", Boolean(CHAT.sinLeer));
  lanzador.setAttribute("aria-label", CHAT.sinLeer ? "Abrir el asistente: hay una respuesta nueva" : CHAT.escribiendo ? "Abrir el asistente: está respondiendo" : "Abrir el asistente");
}

function alternarChat(abrir) {
  CHAT.abierto = abrir;
  if (abrir) CHAT.sinLeer = false;
  panelChat.hidden = !abrir;
  pintarLanzador();
  if (abrir) { pintarChat(); bajar(); entrada.focus(); }
}

/* lo llama refrescar(): cambiar de usuario empieza otra conversación y sin sesión no hay asistente */
function actualizarAsistente() {
  if (CHAT.usuario !== APP.usuario?.id) {
    detenerRespuesta();
    Object.assign(CHAT, {conversaciones: conversacionesVacias(), sinLeer: false, usuario: APP.usuario?.id, modo: "conversar", grafica: null});
    if (CHAT.abierto) alternarChat(false);
  }
  pintarLanzador();
}
