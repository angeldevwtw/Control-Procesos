/* Creación de elementos y controles de formulario. */
"use strict";

function el(etiqueta, atributos = {}, ...hijos) {
  const nodo = document.createElement(etiqueta);
  for (const [clave, valor] of Object.entries(atributos)) {
    if (valor == null || valor === false) continue;
    if (clave.startsWith("on")) nodo.addEventListener(clave.slice(2), valor);
    else if (clave === "html") nodo.innerHTML = valor;
    else nodo.setAttribute(clave, valor === true ? "" : valor);
  }
  for (const hijo of hijos.flat(Infinity)) if (hijo != null && hijo !== false) nodo.append(hijo instanceof Node ? hijo : String(hijo));
  return nodo;
}

const opcion = (valor, texto = valor, elegido = false) => el("option", {value: valor, selected: elegido}, texto);
function selector(valores, actual, alCambiar, todos, extra = {}) {
  return el("select", {onchange: e => alCambiar(e.target.value), ...extra},
    todos ? opcion("", todos, !actual) : null,
    valores.map(v => Array.isArray(v) ? opcion(String(v[0]), v[1], String(v[0]) === String(actual)) : opcion(v, v, v === actual)));
}
const buscador = (valor, alCambiar) => el("div", {class: "buscador-local"}, icono("buscar", 2, 16),
  el("input", {type: "search", placeholder: "Buscar…", value: valor, "aria-label": "Buscar", onchange: e => alCambiar(e.target.value.trim())}));
/* fecha escrita como dd/mm/aaaa (el control nativo del navegador la muestra como mm/dd/aaaa en Windows en inglés)
   con un botón que abre el calendario del navegador; alCambiar recibe la fecha ISO o "" si no es válida */
function entradaFecha(valorIso, alCambiar, {min, max} = {}) {
  const aTexto = v => v ? v.split("-").reverse().join("/") : "";
  const texto = el("input", {type: "text", inputmode: "numeric", placeholder: "dd/mm/aaaa", maxlength: 10, value: aTexto(valorIso), "aria-label": "Fecha (día/mes/año)"});
  const nativo = el("input", {type: "date", tabindex: -1, "aria-hidden": "true", class: "fecha-nativa", min, max, value: valorIso || ""});
  const validar = () => {
    const m = texto.value.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    const d = m && new Date(+m[3], m[2] - 1, +m[1]);
    const ok = d && d.getDate() === +m[1] && d.getMonth() === m[2] - 1 && (!min || iso(d) >= min) && (!max || iso(d) <= max);
    texto.classList.toggle("error", Boolean(texto.value) && !ok);
    alCambiar(ok ? iso(d) : "");
  };
  texto.addEventListener("input", () => {
    const n = texto.value.replace(/\D/g, "").slice(0, 8);
    texto.value = [n.slice(0, 2), n.slice(2, 4), n.slice(4)].filter(Boolean).join("/");
    if (n.length === 8) validar();
  });
  texto.addEventListener("change", validar);
  nativo.addEventListener("change", () => { texto.value = aTexto(nativo.value); validar(); });
  return el("span", {class: "entrada-fecha"}, texto, nativo,
    el("button", {type: "button", class: "icono-boton", "aria-label": "Abrir calendario", title: "Abrir calendario",
      onclick: () => { nativo.value = texto.classList.contains("error") ? "" : texto.value.split("/").reverse().join("-"); nativo.showPicker?.(); }}, icono("calendario", 2, 15)));
}

const campo = (texto, control, clase = "") => el("label", {class: `campo ${clase}`}, el("span", {}, texto), control);
const segmento = (opciones, actual, alCambiar) => el("div", {class: "segmento"}, opciones.map(([v, t]) =>
  el("button", {"aria-pressed": String(v === actual), onclick: () => alCambiar(v)}, t)));
