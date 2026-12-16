/* Ingreso con usuario y clave (solo con servidor). Cuatro casos: entrar, cambiar la clave temporal al primer ingreso,
   cambiar la clave estando adentro (ingreso#clave) y crear la primera cuenta, de administrador, cuando aún no hay ninguna. */
"use strict";

const $ = id => document.getElementById(id);
const cambioVoluntario = location.hash === "#clave";
let pidiendoNueva = false;
let configuracionInicial = false;

function mostrarPasos(...pasos) {
  for (const nodo of document.querySelectorAll("[data-paso]")) {
    const visible = nodo.dataset.paso.split(" ").some(p => pasos.includes(p));
    nodo.hidden = !visible;
    nodo.querySelector("input").required = visible;
  }
}

function mostrarError(texto) {
  $("error").textContent = texto;
  $("error").hidden = !texto;
}

function pedirClaveNueva(explicacion, boton) {
  pidiendoNueva = true;
  $("explicacion").textContent = explicacion;
  $("explicacion").hidden = false;
  $("enviar").textContent = boton;
  $("nueva").focus();
}

async function enviar(url, cuerpo) {
  const r = await fetch(url, {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify(cuerpo)});
  if (r.status === 429) throw new Error("Demasiados intentos. Espera un minuto y vuelve a probar.");
  if (r.status === 409) return "cambiar";
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).detail || "No se pudo entrar. Intenta de nuevo.");
  return "listo";
}

function claveNuevaValida() {
  if ($("nueva").value.length < 10) return mostrarError("La clave nueva debe tener al menos 10 caracteres"), false;
  if ($("nueva").value !== $("repetida").value) return mostrarError("Las dos claves nuevas no coinciden"), false;
  return true;
}

$("formulario").addEventListener("submit", async e => {
  e.preventDefault();
  mostrarError("");
  if (pidiendoNueva && !claveNuevaValida()) return;
  $("enviar").disabled = true;
  try {
    const resultado = configuracionInicial
      ? await enviar("api/configuracion-inicial", {login: $("login").value, nombre: $("nombre").value, clave: $("nueva").value})
      : cambioVoluntario
      ? await enviar("api/sesion/clave", {actual: $("clave").value, nueva: $("nueva").value})
      : await enviar("api/sesion", {login: $("login").value, clave: $("clave").value, nueva: pidiendoNueva ? $("nueva").value : null});
    if (resultado === "cambiar") {
      mostrarPasos("nueva");
      pedirClaveNueva("Es tu primer ingreso o te restablecieron la clave: elige una clave nueva.", "Guardar clave y entrar");
    } else location.href = "./";
  } catch (error) {
    mostrarError(error.message);
  } finally {
    $("enviar").disabled = false;
  }
});

document.querySelector(".ver-clave").addEventListener("click", e => {
  const ver = $("clave").type === "password";
  $("clave").type = ver ? "text" : "password";
  e.currentTarget.classList.toggle("activo", ver);
  e.currentTarget.setAttribute("aria-label", ver ? "Ocultar clave" : "Mostrar clave");
  e.currentTarget.title = e.currentTarget.getAttribute("aria-label");
  $("clave").focus();
});

if (cambioVoluntario) {
  $("titulo").textContent = "Cambiar mi clave";
  $("texto-clave").textContent = "Clave actual";
  mostrarPasos("actual", "nueva");
  pedirClaveNueva("Al cambiarla se cierran tus sesiones en otros equipos.", "Guardar clave");
  $("clave").focus();
} else {
  mostrarPasos("entrar");
  $("login").focus();
  fetch("api/configuracion-inicial").then(r => r.json()).then(({pendiente}) => {
    if (!pendiente) return;
    configuracionInicial = true;
    $("titulo").textContent = "Primera vez: crea tu cuenta";
    mostrarPasos("inicial", "nueva");
    pedirClaveNueva("Todavía no hay ninguna cuenta. La tuya queda como administradora y con ella creas las demás en el menú Cuentas.", "Crear mi cuenta y entrar");
    $("nombre").focus();
  }).catch(() => {});
}
