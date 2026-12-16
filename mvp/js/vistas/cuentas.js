/* Cuentas (solo con servidor y para administradores): quién entra, con qué rol y coordinación en cada espacio,
   claves temporales, bloqueos y desactivación. Lo que se cambia aquí va directo a la base. */
"use strict";

const esAdministrador = () => Boolean(window.SERVIDOR?.cuenta?.administrador);
const ROLES_CUENTA = ["analista", "lider", "direccion"].map(r => [r, ROLES[r].nombre]);

async function cargarCuentas() {
  APP.cuentas = {...APP.cuentas, cargando: true};
  try { APP.cuentas = {datos: await pedir("GET", "api/admin")}; } catch (e) { APP.cuentas = {error: e.message}; }
  /* los modales viven fuera de #app: la lista de atrás se puede volver a dibujar aunque haya uno abierto */
  refrescar();
}

/* cada cambio se envía, se recargan las cuentas y se avisa; devuelve la respuesta o null si falló */
async function cambiarCuenta(metodo, ruta, cuerpo, texto) {
  try {
    const r = await pedir(metodo, `api/admin/${ruta}`, cuerpo);
    if (r?.aviso) aviso(r.aviso); else if (texto) aviso(texto);
    return r || {};
  } catch (e) {
    aviso(`No se guardó: ${e.message}`);
    return null;
  } finally {
    cargarCuentas();
  }
}

const espacioCuenta = id => APP.cuentas.datos.espacios.find(e => e.id === id);
const variosEspacios = () => APP.cuentas.datos.espacios.length > 1;

/* sugerencia de usuario: inicial del nombre y primer apellido, sin tildes (Daniela Manco → dmanco) */
function loginSugerido(nombre) {
  const partes = nombre.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z ]/g, "").split(" ").filter(Boolean);
  return partes.length > 1 ? partes[0][0] + partes[1] : partes[0] || "";
}

function estadoCuenta(x) {
  if (!x.activa) return etiqueta("Desactivada", "mal");
  if (x.bloqueadaHasta) return etiqueta(`Bloqueada hasta las ${new Date(x.bloqueadaHasta).toLocaleTimeString("es-CO", {hour: "2-digit", minute: "2-digit"})}`, "alerta");
  if (x.debeCambiarClave) return etiqueta("Con clave temporal", "alerta");
  return etiqueta("Activa", "bien");
}

const textoAcceso = a => [variosEspacios() ? espacioCuenta(a.espacio)?.ruta : null, ROLES[a.rol]?.nombre || a.rol, a.coordinacion].filter(Boolean).join(" · ");

function vistaCuentas(c) {
  const estado = APP.cuentas || {};
  if (!estado.datos && !estado.cargando && !estado.error) cargarCuentas();
  tituloPagina(c, "Cuentas", "Quién entra a la aplicación, con qué rol y a qué espacios",
    estado.datos ? [el("button", {class: "boton", onclick: nuevoEspacioModal}, icono("nuevo", 2, 15), "Nuevo espacio"),
      el("button", {class: "boton primario", onclick: nuevaCuentaModal}, icono("mas", 2.5, 15), "Nueva cuenta")] : []);
  if (!estado.datos) return c.append(vacio(estado.error ? `No se pudieron cargar las cuentas: ${estado.error}` : "Cargando cuentas…"));
  const {cuentas} = estado.datos;
  c.append(tarjeta(`${plural(cuentas.length, "cuenta", "cuentas")}`,
    "Cada persona entra con su usuario; la clave que le asignes es temporal y la cambia al entrar. Su nombre debe ser igual al del check list para que vea sus actividades",
    el("div", {class: "envoltura-tabla"}, el("table", {class: "tabla"},
      el("thead", {}, el("tr", {}, ["Persona", "Usuario", "Acceso", "Estado", ""].map(t => el("th", {}, t)))),
      el("tbody", {}, cuentas.map(x => el("tr", {class: "clic", onclick: () => administrarCuentaModal(x)},
        el("td", {}, el("span", {class: "con-avatar"}, avatar(x.nombre, "chico"), x.nombre)),
        el("td", {}, el("code", {}, x.login), x.administrador ? [" ", etiqueta("Administrador")] : null),
        el("td", {}, x.accesos.length ? x.accesos.map(a => el("div", {}, textoAcceso(a))) : el("span", {class: "gris"}, "Sin acceso")),
        el("td", {}, estadoCuenta(x)),
        el("td", {class: "derecha"}, el("button", {class: "boton chico"}, "Administrar"))))))), {clase: "sin-relleno"}));
}

/* rol y coordinación de un acceso; la coordinación vacía se toma del check list */
function camposAcceso(datos, espacio) {
  const coordinaciones = () => espacioCuenta(datos.espacio || espacio)?.coordinaciones || [];
  const coordinacion = selector(coordinaciones(), datos.coordinacion || "", v => { datos.coordinacion = v; }, "Según el check list", {disabled: datos.rol === "direccion"});
  return [
    campo("Rol", selector(ROLES_CUENTA, datos.rol, v => {
      datos.rol = v;
      coordinacion.disabled = v === "direccion";
      if (v === "direccion") { coordinacion.value = ""; datos.coordinacion = ""; }
    })),
    campo("Coordinación", coordinacion),
  ];
}

function nuevaCuentaModal() {
  const espacios = APP.cuentas.datos.espacios;
  const datos = {login: "", nombre: "", clave: "", administrador: false, espacio: espacios[0].id, rol: "analista", coordinacion: ""};
  const lista = el("datalist", {id: "personas-check-list"});
  const llenarPersonas = () => lista.replaceChildren(...espacioCuenta(datos.espacio).personas.map(n => el("option", {value: n})));
  llenarPersonas();
  const login = el("input", {type: "text", autocomplete: "off", oninput: e => { datos.login = e.target.value.trim(); login.dataset.tocado = "1"; }});
  const nombre = el("input", {type: "text", list: lista.id, autocomplete: "off", placeholder: "Como aparece en el check list", oninput: e => {
    datos.nombre = e.target.value.trim();
    if (!login.dataset.tocado) { login.value = loginSugerido(datos.nombre); datos.login = login.value; }
  }});
  modal("Nueva cuenta", "La clave es temporal: la persona elige una propia al entrar por primera vez", el("div", {class: "formulario"},
    variosEspacios() ? campo("Espacio", selector(espacios.map(e => [e.id, e.ruta]), datos.espacio, v => { datos.espacio = v; llenarPersonas(); })) : null,
    campo("Nombre", nombre), lista,
    campo("Usuario para entrar", login),
    el("div", {class: "rejilla-campos"}, camposAcceso(datos)),
    campo("Clave temporal", el("input", {type: "text", autocomplete: "off", placeholder: "Vacía: se genera una", oninput: e => { datos.clave = e.target.value; }})),
    el("label", {class: "casilla"}, el("input", {type: "checkbox", onchange: e => { datos.administrador = e.target.checked; }}), "Administrador: puede crear y cambiar cuentas")), cerrar => [
    el("button", {class: "boton", onclick: cerrar}, "Cancelar"),
    el("button", {class: "boton primario", onclick: async () => {
      if (!datos.nombre || !datos.login) return aviso("Escribe el nombre y el usuario");
      const r = await cambiarCuenta("POST", "cuentas", {login: datos.login, nombre: datos.nombre, clave: datos.clave || null, administrador: datos.administrador,
        acceso: {espacio: datos.espacio, rol: datos.rol, coordinacion: datos.coordinacion || null}});
      if (!r) return;
      cerrar();
      mostrarClave(datos.nombre, datos.login, r.clave);
    }}, "Crear cuenta")]);
  setTimeout(() => nombre.focus(), 0);
}

/* un espacio nuevo (País › Grupo › Empresa › Proyecto) queda vacío: se le da acceso a su dirección, que crea lo demás */
function nuevoEspacioModal() {
  const datos = {pais: "", grupo: "", empresa: "", proyecto: ""};
  const entrada = (clave, texto, ejemplo) => campo(texto, el("input", {type: "text", placeholder: ejemplo, oninput: e => { datos[clave] = e.target.value.trim(); }}));
  modal("Nuevo espacio", "Un apartado aparte: sus actividades, personas y alertas no se cruzan con los demás", el("div", {class: "formulario"},
    el("div", {class: "rejilla-campos"}, entrada("pais", "País", "Panamá"), entrada("grupo", "Grupo empresarial", "Grupo Cibest"),
      entrada("empresa", "Empresa", "Banistmo"), entrada("proyecto", "Proyecto", "Empleados")),
    el("p", {class: "nota"}, "Después dale acceso a una persona con rol Dirección en «Administrar»: ella crea las coordinaciones, filiales, el equipo y las actividades.")), cerrar => [
    el("button", {class: "boton", onclick: cerrar}, "Cancelar"),
    el("button", {class: "boton primario", onclick: async () => {
      if (Object.values(datos).some(v => !v)) return aviso("Escribe el país, el grupo, la empresa y el proyecto");
      if (await cambiarCuenta("POST", "espacios", datos)) cerrar();
    }}, "Crear espacio")]);
}

/* la clave se ve una sola vez: no queda guardada en ningún lado más que cifrada */
function mostrarClave(nombre, login, clave) {
  modal("Clave temporal", `Entrégasela a ${nombre}. No se vuelve a mostrar; al entrar elige una propia`, el("div", {class: "formulario"},
    el("dl", {class: "ficha"}, el("dt", {}, "Usuario"), el("dd", {}, el("code", {}, login)), el("dt", {}, "Clave temporal"), el("dd", {}, el("code", {class: "clave-temporal"}, clave))),
    el("p", {class: "nota"}, `Dirección para entrar: ${location.origin}${location.pathname}`)), cerrar => [
    el("button", {class: "boton", onclick: () => navigator.clipboard.writeText(`Usuario: ${login}\nClave temporal: ${clave}\n${location.origin}${location.pathname}`).then(() => aviso("Copiado"))}, "Copiar"),
    el("button", {class: "boton primario", onclick: cerrar}, "Listo")]);
}

function administrarCuentaModal(x) {
  const propia = x.login === SERVIDOR.cuenta.login;
  const sinAcceso = APP.cuentas.datos.espacios.filter(e => !x.accesos.some(a => a.espacio === e.id));
  const filaAcceso = a => {
    const datos = {...a};
    return el("div", {class: "acceso-cuenta"},
      variosEspacios() ? el("b", {}, espacioCuenta(a.espacio)?.ruta) : null,
      el("div", {class: "rejilla-campos"}, camposAcceso(datos, a.espacio),
        el("div", {class: "acciones"},
          el("button", {class: "boton chico", onclick: async () => { if (await cambiarCuenta("PUT", `cuentas/${x.id}/accesos`, datos, "Acceso guardado")) cerrarModal(); }}, "Guardar"),
          el("button", {class: "boton chico", onclick: async () => { if (await cambiarCuenta("DELETE", `cuentas/${x.id}/accesos/${encodeURIComponent(a.espacio)}`, null, "Acceso quitado")) cerrarModal(); }}, "Quitar acceso"))));
  };
  const nuevoAcceso = {espacio: sinAcceso[0]?.id, rol: "analista", coordinacion: ""};
  const clave = el("input", {type: "text", autocomplete: "off", placeholder: "Vacía: se genera una"});
  const estado = (activa, administrador, texto) => cambiarCuenta("PUT", `cuentas/${x.id}`, {activa, administrador}, texto).then(r => { if (r) cerrarModal(); });

  const cerrarModal = modal(x.nombre, `Usuario ${x.login}`, el("div", {class: "formulario"},
    el("h3", {}, "Acceso"),
    x.accesos.length ? x.accesos.map(filaAcceso) : el("p", {class: "nota"}, "No entra a ningún espacio."),
    sinAcceso.length ? el("div", {class: "acceso-cuenta"}, el("b", {}, "Dar acceso a otro espacio"),
      el("div", {class: "rejilla-campos"},
        campo("Espacio", selector(sinAcceso.map(e => [e.id, e.ruta]), nuevoAcceso.espacio, v => { nuevoAcceso.espacio = v; })),
        camposAcceso(nuevoAcceso),
        el("div", {class: "acciones"}, el("button", {class: "boton chico", onclick: async () => {
          if (await cambiarCuenta("PUT", `cuentas/${x.id}/accesos`, nuevoAcceso, "Acceso agregado")) cerrarModal();
        }}, "Agregar")))) : null,
    el("h3", {}, "Clave"),
    el("div", {class: "rejilla-campos"}, campo("Clave temporal nueva", clave),
      el("div", {class: "acciones"}, el("button", {class: "boton chico", onclick: async () => {
        const r = await cambiarCuenta("POST", `cuentas/${x.id}/clave`, {clave: clave.value || null});
        if (!r) return;
        cerrarModal();
        mostrarClave(x.nombre, x.login, r.clave);
      }}, "Restablecer clave"))),
    el("p", {class: "nota"}, "Restablecer también la desbloquea y cierra sus sesiones abiertas."),
    el("h3", {}, "Cuenta"),
    propia ? el("p", {class: "nota"}, "Es tu cuenta: no puedes desactivarla ni quitarte el permiso de administrador.") :
      el("div", {class: "acciones"},
        el("button", {class: "boton chico", onclick: () => estado(!x.activa, x.administrador, x.activa ? "Cuenta desactivada" : "Cuenta activada")},
          x.activa ? "Desactivar cuenta" : "Activar cuenta"),
        el("button", {class: "boton chico", onclick: () => estado(x.activa, !x.administrador, "Permiso de administrador actualizado")},
          x.administrador ? "Quitar administrador" : "Hacer administrador"))), cerrar => [el("button", {class: "boton", onclick: cerrar}, "Cerrar")]);
}
