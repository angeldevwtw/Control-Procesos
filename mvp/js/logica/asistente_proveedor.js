/* Proveedor del asistente: entrega la respuesta en pedazos para que la pantalla la vaya escribiendo.
   Con el modelo activado responde el aprobado en el servidor (en la demo, OpenRouter); si falla antes de escribir, contesta por reglas y lo avisa. */
"use strict";

const esperar = (ms, senal) => new Promise((ok, falla) => {
  const t = setTimeout(ok, ms);
  senal?.addEventListener("abort", () => { clearTimeout(t); falla(new DOMException("Detenido", "AbortError")); }, {once: true});
});

/* parte el texto en trozos de 1 a 3 palabras con pausas cortas, como llega un modelo real */
async function* escribirPorReglas(pregunta, u, senal, historial, ctx) {
  const r = responderPorReglas(pregunta, u, historial, ctx);
  await esperar(450 + Math.random() * 400, senal);
  const trozos = r.texto.match(/\S+\s*|\s+/g) || [];
  for (let i = 0; i < trozos.length;) {
    const n = 1 + Math.floor(Math.random() * 3);
    yield {texto: trozos.slice(i, i + n).join("")};
    i += n;
    await esperar(18 + Math.random() * 40, senal);
  }
  yield {fin: true, acciones: r.acciones, intencion: r.intencion};
}

/* único punto que usa la pantalla: {texto} por pedazo, {estado} mientras consulta, {aviso} si cambió a reglas y {fin, acciones} al terminar.
   ctx: {modo, grafica} del chat */
async function* responderAsistente(pregunta, historial, u, senal, ctx = {}) {
  if (!configAsistente().usarModelo) { yield* escribirPorReglas(pregunta, u, senal, historial, ctx); return; }
  let escribio = false;
  try {
    for await (const parte of escribirConModelo(pregunta, historial, u, senal, ctx)) {
      if (parte.texto) escribio = true;
      yield parte;
    }
  } catch (e) {
    if (e.name === "AbortError" || escribio) throw e;
    yield {aviso: `${e.message} Respondí con reglas.`};
    yield* escribirPorReglas(pregunta, u, senal, historial, ctx);
  }
}

const nombreModo = () => {
  const cfg = configAsistente();
  if (!cfg.usarModelo) return "Reglas, sin modelo";
  return cfg.servidor ? cfg.modelo : `${nombreCorto(cfg.modelo)} · OpenRouter gratis`;
};
