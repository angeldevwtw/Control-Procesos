/* Vista previa de la presentación: qué diapositivas trae y los textos que se pueden revisar antes de descargar.
   Los mensajes clave y las recomendaciones salen con reglas; el asistente puede redactarlos de nuevo si la persona lo pide. */
"use strict";

const lineasDe = area => area.value.split("\n").map(l => l.replace(/^\s*(?:[-•*]|\d+[.)])\s*/, "").trim()).filter(Boolean);

function vistaPreviaPresentacion(u, f) {
  const c = contenidoPresentacion(u, f);
  const diapositivas = ["Portada", "Resumen ejecutivo", ...c.graficas.map(g => g.titulo), "Pendientes", "Qué revisar"];
  const area = (lineas, filas) => el("textarea", {rows: filas}, lineas.join("\n"));
  const mensajes = area(c.mensajes, 4), recomendaciones = area(c.recomendaciones, 5);
  let modelo = null;

  const origen = el("div");
  const pintarOrigen = (tono, texto) => origen.replaceChildren(el("div", {class: `aviso-linea ${tono}`}, icono(tono === "info" ? "ayuda" : "alerta", 2, 16), texto));
  pintarOrigen("info", "Escritos con reglas a partir de las cifras. Puedes editarlos: uno por línea.");

  const cfg = configAsistente();
  const redactar = cfg.usarModelo ? el("button", {class: "boton", onclick: async () => {
    redactar.disabled = true;
    redactar.lastChild.textContent = "Redactando…";
    try {
      const r = await textoDelModelo([{role: "system", content: instruccionesPresentacion(u)}, {role: "user", content: JSON.stringify(datosParaRedactar(c))}]);
      const textos = leerRedaccion(r.texto);
      if (!textos) throw new Error(r.texto.trim() ? "El asistente no devolvió los textos en el formato esperado." : "El asistente no devolvió texto.");
      if (!cuerpo.isConnected) return;
      mensajes.value = textos.mensajes.join("\n");
      recomendaciones.value = textos.recomendaciones.join("\n");
      modelo = r.modelo;
      const advertencia = verificarRespuesta([...textos.mensajes, ...textos.recomendaciones].join("\n"));
      pintarOrigen(advertencia ? "alerta" : "info", advertencia
        || `Redactados por el asistente (${r.modelo}). Revísalos antes de descargar: las cifras deben coincidir con las del tablero.`);
    } catch (e) {
      if (cuerpo.isConnected) pintarOrigen("alerta", `${e.message} Quedan los textos escritos con reglas.`);
    } finally {
      redactar.disabled = false;
      redactar.lastChild.textContent = "Redactar con el asistente";
    }
  }}, mascota(16), el("span", {}, "Redactar con el asistente")) : null;

  const cuerpo = el("div", {class: "formulario"},
    el("p", {class: "texto-modal"}, `${plural(diapositivas.length, "diapositiva", "diapositivas")} con el periodo y los filtros del tablero. Las cifras, las gráficas y su análisis salen de las mismas reglas de la pantalla.`),
    el("ol", {class: "lista-diapositivas"}, diapositivas.map(d => el("li", {}, d))),
    redactar ? el("div", {class: "fila-redactar"}, redactar, el("span", {class: "gris"}, "Reescribe los mensajes y las recomendaciones con las cifras ya calculadas")) : null,
    campo("Mensajes clave", mensajes),
    campo("Qué revisar (recomendaciones)", recomendaciones),
    origen);

  modal("Presentación del reporte", `${c.periodo} · ${c.ambito}${c.filtros.length ? ` · ${c.filtros.join(" · ")}` : ""}`, cuerpo, cerrar => {
    const descargar = el("button", {class: "boton primario", onclick: async () => {
      const textos = {mensajes: lineasDe(mensajes), recomendaciones: lineasDe(recomendaciones), modelo};
      if (!textos.mensajes.length) return aviso("Escribe al menos un mensaje clave.");
      descargar.disabled = true;
      try {
        await descargarPresentacion(c, textos);
        cerrar();
        aviso("Presentación descargada");
      } catch (e) {
        aviso(e.message);
      } finally { descargar.disabled = false; }
    }}, icono("bajar", 2.5, 14), "Descargar presentación");
    return [el("button", {class: "boton", onclick: cerrar}, "Cancelar"), descargar];
  });
}
