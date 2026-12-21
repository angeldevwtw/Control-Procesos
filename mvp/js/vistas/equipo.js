/* Equipo, coordinaciones y filiales del espacio, e historial de lo administrado (con servidor; Api/EndpointsEquipo.cs y
   EndpointsEstructura.cs). La dirección administra todo; la líder, las analistas de su coordinación. Cada cambio va a la base,
   se recargan catálogo y estado para que la pantalla quede igual a lo guardado, y queda en el historial. */
"use strict";

async function cargarEquipo() {
  APP.config.equipo = {cargando: true};
  try { APP.config.equipo = {lista: await pedir("GET", rutaEspacio("equipo"))}; } catch (e) { APP.config.equipo = {error: e.message}; }
  refrescar();
}

/* coordinaciones, filiales y líderes viven en el catálogo: se vuelve a pedir para que toda la pantalla los vea */
async function recargarCatalogo() {
  try { Object.assign(CATALOGO, await pedir("GET", `api/espacios/${encodeURIComponent(CATALOGO.espacio)}/catalogo`)); } catch (e) { /* queda el anterior */ }
  await recargarEstado();
  APP.usuarios = usuarios(APP.estado);
  refrescar();
}

/* envía un cambio de administración y recarga; devuelve la respuesta ({} si no trae cuerpo) o null si no se guardó */
async function administrar(metodo, ruta, cuerpo, texto) {
  try {
    const r = await pedir(metodo, rutaEspacio(ruta), cuerpo);
    if (r?.aviso) aviso(r.aviso); else if (texto) aviso(texto);
    return r || {};
  } catch (e) {
    aviso(`No se guardó: ${e.message}`);
    return null;
  } finally {
    APP.config.equipo = null;
    APP.config.historial = undefined;
    await recargarCatalogo();
  }
}

const nombreRol = x => x.lider ? `Líder de ${x.lider}` : ROLES[x.rol]?.nombre || x.rol;
const esDireccion = () => puede(APP.usuario, "usuarios");

function estadoCuentaEquipo(x) {
  if (!x.cuenta) return el("span", {class: "gris"}, "Sin cuenta");
  const c = x.cuenta;
  return [el("code", {}, c.login), " ", !c.activa ? etiqueta("Desactivada", "mal") : c.bloqueada ? etiqueta("Bloqueada", "alerta")
    : c.debeCambiarClave ? etiqueta("Clave temporal", "alerta") : etiqueta("Activa", "bien")];
}

function equipoCargado(c) {
  const e = APP.config.equipo;
  if (!e) cargarEquipo();
  if (e?.lista) return e.lista;
  c.append(tarjeta("Equipo", null, vacio(e?.error ? `No se pudo cargar el equipo: ${e.error}` : "Cargando el equipo…")));
  return null;
}

function seccionEquipo(c) {
  if (!CON_SERVIDOR) return seccionEquipoDemo(c);
  const lista = equipoCargado(c);
  if (!lista) return;
  const u = APP.usuario, f = APP.config, sinCoordinacion = "Dirección (sin coordinación)";
  /* la dirección ve a todo el espacio: filtra por coordinación para revisar un equipo */
  const deCoordinacion = x => x.coordinacion || sinCoordinacion;
  const visibles = esDireccion() && f.equipoCoordinacion ? lista.filter(x => deCoordinacion(x) === f.equipoCoordinacion) : lista;
  if (esDireccion()) c.append(el("div", {class: "filtros"}, campo("Coordinación",
    selector([...new Set(lista.map(deCoordinacion))].sort(), f.equipoCoordinacion || "", v => { f.equipoCoordinacion = v; refrescar(); }, "Todas"))));
  c.append(tarjeta(plural(visibles.length, "persona", "personas"),
    esDireccion() ? "Quién trabaja en el espacio, con su rol, coordinación, correo y cuenta. La líder de cada coordinación se asigna en «Coordinaciones y filiales»"
      : `Las analistas de ${u.coordinacion}: agrégalas, crea su cuenta, restablece su clave o desactívala cuando se vayan`,
    el("div", {class: "envoltura-tabla"}, el("table", {class: "tabla"},
      el("thead", {}, el("tr", {}, ["Persona", "Rol", "Coordinación", "Correo", "Cuenta", "Actividades", ""].map(t => el("th", {class: t === "Actividades" ? "num" : null}, t)))),
      el("tbody", {}, visibles.map(x => el("tr", {class: x.editable || x.propia ? "clic" : "", onclick: x.editable || x.propia ? () => administrarPersonaModal(x) : null},
        el("td", {}, el("span", {class: "con-avatar"}, avatar(x.nombre, "chico"), x.nombre, x.propia ? [" ", etiqueta("Tú", "morado")] : null)),
        el("td", {}, nombreRol(x)), el("td", {}, x.coordinacion || "Todas"), el("td", {}, x.correo || el("span", {class: "gris"}, "Sin correo")),
        el("td", {}, estadoCuentaEquipo(x)), el("td", {class: "num"}, fmtNum(x.actividades)),
        el("td", {class: "derecha"}, x.editable || x.propia ? el("button", {class: "boton chico"}, "Administrar") : null)))))),
    {clase: "sin-relleno", accion: el("button", {class: "boton primario", onclick: nuevaPersonaModal}, icono("nuevo", 2, 15), "Agregar persona")}));
}

/* en la demo no hay cuentas: solo los correos de cada quien */
function seccionEquipoDemo(c) {
  c.append(tarjeta("Usuarios", "El correo se usa en los avisos. Con el servidor aquí se agregan personas y se les crea la cuenta", el("div", {class: "envoltura-tabla"}, el("table", {class: "tabla"},
    el("thead", {}, el("tr", {}, ["Usuario", "Rol", "Coordinación", "Correo", "Actividades a cargo"].map(t => el("th", {}, t)))),
    el("tbody", {}, APP.usuarios.map(x => el("tr", {},
      el("td", {}, el("span", {class: "con-avatar"}, avatar(x.nombre, "chico"), x.nombre)), el("td", {}, ROLES[x.rol].nombre), el("td", {}, x.coordinacion || "Todas"),
      el("td", {}, el("input", {type: "email", class: "input-chico", placeholder: "nombre@empresa.com", value: correoDe(x.nombre), "aria-label": `Correo de ${x.nombre}`,
        onchange: e => { definirCorreo(APP.estado, x.nombre, e.target.value); guardar(); aviso("Correo guardado"); }})),
      el("td", {}, x.rol === "analista" ? fmtNum(CATALOGO.actividades.filter(a => a.responsables.includes(x.nombre)).length) : "–")))))), {clase: "sin-relleno"}));
}

/* rol y coordinación que puede dar quien administra: la líder solo analistas de su coordinación */
function camposRol(datos) {
  const u = APP.usuario, coordinaciones = Object.keys(CATALOGO.lideres);
  const coordinacion = selector(u.coordinacion ? [u.coordinacion] : coordinaciones, datos.coordinacion, v => { datos.coordinacion = v; }, "Elige…",
    {disabled: Boolean(u.coordinacion) || datos.rol === "direccion" ? true : null});
  return [
    campo("Rol", selector(esDireccion() ? [["analista", "Analista"], ["direccion", "Dirección"]] : [["analista", "Analista"]], datos.rol, v => {
      datos.rol = v;
      coordinacion.disabled = Boolean(u.coordinacion) || v === "direccion";
    }, null, {disabled: esDireccion() ? null : true})),
    campo("Coordinación", coordinacion)];
}

function nuevaPersonaModal() {
  const u = APP.usuario, enEquipo = new Set(APP.config.equipo.lista.map(x => x.nombre));
  const datos = {nombre: "", rol: "analista", coordinacion: u.coordinacion || Object.keys(CATALOGO.lideres)[0] || "", correo: "", conCuenta: true, login: ""};
  const lista = el("datalist", {id: "personas-sin-equipo"}, [...new Set(CATALOGO.actividades.flatMap(a => a.responsables))].filter(n => !enEquipo.has(n)).sort().map(n => el("option", {value: n})));
  const login = el("input", {type: "text", autocomplete: "off", oninput: e => { datos.login = e.target.value.trim(); login.dataset.tocado = "1"; }});
  const nombre = el("input", {type: "text", list: lista.id, autocomplete: "off", placeholder: "Nombre y apellido, como en el check list", oninput: e => {
    datos.nombre = e.target.value.trim();
    if (!login.dataset.tocado) { login.value = loginSugerido(datos.nombre); datos.login = login.value; }
  }});
  const campoLogin = campo("Usuario para entrar", login);
  modal("Agregar persona", esDireccion() ? "Analista o dirección. Para que sea líder, agrégala y asígnala en «Coordinaciones y filiales»" : `Analista de ${u.coordinacion}`,
    el("div", {class: "formulario"},
      campo("Nombre", nombre), lista,
      el("div", {class: "rejilla-campos"}, camposRol(datos)),
      campo("Correo", el("input", {type: "email", autocomplete: "off", placeholder: "nombre@empresa.com", oninput: e => { datos.correo = e.target.value.trim(); }})),
      el("label", {class: "casilla"}, el("input", {type: "checkbox", checked: true, onchange: e => { datos.conCuenta = e.target.checked; campoLogin.hidden = !e.target.checked; }}),
        "Crear su cuenta para entrar (recibe una clave temporal)"),
      campoLogin), cerrar => [
      el("button", {class: "boton", onclick: cerrar}, "Cancelar"),
      el("button", {class: "boton primario", onclick: async () => {
        if (!datos.nombre) return aviso("Escribe el nombre");
        if (datos.conCuenta && !datos.login) return aviso("Escribe el usuario para entrar");
        const r = await administrar("POST", "equipo", {nombre: datos.nombre, rol: datos.rol, coordinacion: datos.coordinacion, correo: datos.correo,
          login: datos.conCuenta ? datos.login : null}, `${datos.nombre} agregada al equipo`);
        if (!r) return;
        cerrar();
        if (r.clave) mostrarClave(datos.nombre, datos.login, r.clave);
      }}, "Agregar")]);
  setTimeout(() => nombre.focus(), 0);
}

function administrarPersonaModal(x) {
  const datos = {nombre: x.nombre, rol: x.rol, coordinacion: x.coordinacion || "", correo: x.correo};
  const cambiaRol = x.editable && !x.lider;
  const login = el("input", {type: "text", autocomplete: "off", value: loginSugerido(x.nombre)});
  const cerrarModal = modal(x.nombre, nombreRol(x) + (x.coordinacion && !x.lider ? ` · ${x.coordinacion}` : ""), el("div", {class: "formulario"},
    x.editable ? campo("Nombre", el("input", {type: "text", value: x.nombre, oninput: e => { datos.nombre = e.target.value.trim(); }})) : null,
    x.editable ? el("p", {class: "nota"}, "Cambiar el nombre lo lleva a sus actividades, marcas, ausencias e historial.") : null,
    cambiaRol ? el("div", {class: "rejilla-campos"}, camposRol(datos)) : null,
    x.lider ? el("p", {class: "nota"}, `Es líder de ${x.lider}: eso se cambia en «Coordinaciones y filiales».`) : null,
    x.propia ? el("p", {class: "nota"}, "Es tu usuario: aquí solo puedes cambiar tu correo.") : null,
    campo("Correo", el("input", {type: "email", value: x.correo, placeholder: "nombre@empresa.com", oninput: e => { datos.correo = e.target.value.trim(); }})),
    x.editable ? [el("h3", {}, "Cuenta"),
      !x.cuenta ? el("div", {class: "rejilla-campos"}, campo("Usuario para entrar", login),
        el("div", {class: "acciones"}, el("button", {class: "boton chico", onclick: async () => {
          const r = await administrar("POST", `equipo/${x.id}/cuenta`, {login: login.value.trim()}, "Cuenta creada");
          if (!r) return;
          cerrarModal(); mostrarClave(x.nombre, login.value.trim(), r.clave);
        }}, "Crear cuenta")))
        : el("div", {class: "acciones"},
          el("button", {class: "boton chico", onclick: async () => {
            const r = await administrar("POST", `equipo/${x.id}/clave`, null, "Clave restablecida");
            if (!r) return;
            cerrarModal(); mostrarClave(x.nombre, x.cuenta.login, r.clave);
          }}, "Restablecer clave"),
          el("button", {class: "boton chico", onclick: async () => {
            if (await administrar("PUT", `equipo/${x.id}/activa`, {activa: !x.cuenta.activa}, x.cuenta.activa ? "Cuenta desactivada" : "Cuenta activada")) cerrarModal();
          }}, x.cuenta.activa ? "Desactivar cuenta" : "Activar cuenta")),
      x.cuenta ? el("p", {class: "nota"}, "Restablecer la desbloquea y cierra sus sesiones. Desactivar la deja sin entrar; su historia se conserva.") : null] : null), cerrar => [
    el("button", {class: "boton", onclick: cerrar}, "Cerrar"),
    el("button", {class: "boton primario", onclick: async () => {
      if (!datos.nombre) return aviso("Escribe el nombre");
      if (await administrar("PUT", `equipo/${x.id}`, datos, "Cambios guardados")) cerrar();
    }}, "Guardar")]);
}

/* ---------- coordinaciones y filiales (dirección) ---------- */
function seccionEstructura(c) {
  const lista = equipoCargado(c);
  if (!lista) return;
  const actividades = coord => CATALOGO.actividades.filter(a => a.coordinacion === coord && !a.baja).length;
  const personas = coord => lista.filter(x => x.coordinacion === coord).length;
  c.append(tarjeta("Coordinaciones", "Cada una con su líder, que aprueba lo que marca su equipo. Puede quedar sin líder mientras se define: lo suyo lo revisa la dirección",
    el("div", {class: "envoltura-tabla"}, el("table", {class: "tabla"},
      el("thead", {}, el("tr", {}, ["Coordinación", "Líder", "Actividades", "Personas", ""].map(t => el("th", {class: t === "Actividades" || t === "Personas" ? "num" : null}, t)))),
      el("tbody", {}, Object.entries(CATALOGO.lideres).map(([nombre, lider]) => el("tr", {class: "clic", onclick: () => coordinacionModal(nombre, lider, lista)},
        el("td", {}, el("b", {}, nombre)), el("td", {}, lider || el("span", {class: "alerta-texto"}, "Sin líder")),
        el("td", {class: "num"}, fmtNum(actividades(nombre))), el("td", {class: "num"}, fmtNum(personas(nombre))),
        el("td", {class: "derecha"}, el("button", {class: "boton chico"}, "Editar"))))))),
    {clase: "sin-relleno", accion: el("button", {class: "boton primario", onclick: () => coordinacionModal(null, "", lista)}, icono("nuevo", 2, 15), "Nueva coordinación")}));

  const filiales = CATALOGO.filiales || [];
  const mover = (i, d) => { const orden = [...filiales]; [orden[i], orden[i + d]] = [orden[i + d], orden[i]]; administrar("PUT", "filiales/orden", {nombres: orden}, "Orden guardado"); };
  const nueva = el("input", {type: "text", placeholder: "Nombre de la filial", "aria-label": "Nueva filial"});
  c.append(tarjeta("Filiales", "Quién hace cada proceso. El orden es el de las listas",
    el("div", {class: "formulario"},
      el("ul", {class: "lista-orden"}, filiales.map((f, i) => el("li", {},
        el("b", {}, f), el("span", {class: "gris"}, plural(CATALOGO.actividades.filter(a => filialDe(a) === f).length, "actividad", "actividades")), el("span", {class: "espacio"}),
        el("button", {class: "icono-boton", title: "Subir", disabled: i === 0 ? true : null, onclick: () => mover(i, -1)}, icono("subir", 2, 15)),
        el("button", {class: "icono-boton", title: "Bajar", disabled: i === filiales.length - 1 ? true : null, onclick: () => mover(i, 1)}, icono("abajo", 2, 15)),
        el("button", {class: "boton chico", onclick: () => filialModal(f)}, "Renombrar o borrar")))),
      el("div", {class: "fila-agregar"}, nueva, el("button", {class: "boton", onclick: async () => {
        if (!nueva.value.trim()) return aviso("Escribe el nombre de la filial");
        await administrar("POST", "filiales", {nombre: nueva.value.trim()}, "Filial agregada");
      }}, icono("nuevo", 2, 15), "Agregar filial")))));
}

function coordinacionModal(nombre, lider, lista) {
  const datos = {nombre: nombre || "", lider: lider || ""};
  /* puede ser líder quien no sea de la dirección ni lidere otra coordinación */
  const candidatas = lista.filter(x => x.rol !== "direccion" && (!x.lider || x.lider === nombre)).map(x => x.nombre);
  modal(nombre ? `Coordinación ${nombre}` : "Nueva coordinación", nombre ? "Renombrarla lleva el nombre nuevo a sus actividades y personas" : "Luego la líder crea sus actividades y su equipo",
    el("div", {class: "formulario"},
      campo("Nombre", el("input", {type: "text", value: datos.nombre, oninput: e => { datos.nombre = e.target.value.trim(); }})),
      campo("Líder", selector(candidatas, datos.lider, v => { datos.lider = v; }, "Sin líder por ahora")),
      el("p", {class: "nota"}, "Si quien vas a poner de líder no aparece, agrégala primero en «Equipo». Al cambiar de líder, la anterior queda como analista de la coordinación.")), cerrar => [
      nombre ? el("button", {class: "boton texto", onclick: async () => {
        if (await administrar("DELETE", `coordinaciones/${encodeURIComponent(nombre)}`, null, "Coordinación borrada")) cerrar();
      }}, "Borrar") : null,
      el("button", {class: "boton", onclick: cerrar}, "Cancelar"),
      el("button", {class: "boton primario", onclick: async () => {
        if (!datos.nombre) return aviso("Escribe el nombre");
        const r = nombre ? await administrar("PUT", `coordinaciones/${encodeURIComponent(nombre)}`, datos, "Coordinación guardada")
          : await administrar("POST", "coordinaciones", datos, "Coordinación creada");
        if (r) cerrar();
      }}, nombre ? "Guardar" : "Crear")]);
}

function filialModal(nombre) {
  let nuevo = nombre;
  modal(`Filial ${nombre}`, "Renombrarla lleva el nombre nuevo a las actividades que la usan. Solo se borra si ninguna la usa", el("div", {class: "formulario"},
    campo("Nombre", el("input", {type: "text", value: nombre, oninput: e => { nuevo = e.target.value.trim(); }}))), cerrar => [
    el("button", {class: "boton texto", onclick: async () => { if (await administrar("DELETE", `filiales/${encodeURIComponent(nombre)}`, null, "Filial borrada")) cerrar(); }}, "Borrar"),
    el("button", {class: "boton", onclick: cerrar}, "Cancelar"),
    el("button", {class: "boton primario", onclick: async () => {
      if (!nuevo) return aviso("Escribe el nombre");
      if (await administrar("PUT", `filiales/${encodeURIComponent(nombre)}`, {nombre: nuevo}, "Filial renombrada")) cerrar();
    }}, "Guardar")]);
}

/* ---------- historial (dirección) ---------- */
function seccionHistorial(c) {
  const f = APP.config;
  if (f.historial === undefined) {
    f.historial = null;
    pedir("GET", rutaEspacio("historial")).then(d => { f.historial = d; }).catch(e => { f.historial = {error: e.message}; }).finally(refrescar);
  }
  const h = f.historial;
  if (!h || h.error) return c.append(tarjeta("Historial de administración", null, vacio(h ? `No se pudo leer: ${h.error}` : "Cargando…")));
  c.append(tarjeta("Historial de administración", "Quién agregó o cambió personas, cuentas, coordinaciones y filiales. Los cambios de cada actividad están en su ficha",
    h.length ? el("div", {class: "envoltura-tabla"}, el("table", {class: "tabla"},
      el("thead", {}, el("tr", {}, ["Fecha", "Quién", "Qué hizo"].map(t => el("th", {}, t)))),
      el("tbody", {}, h.map(x => el("tr", {}, el("td", {class: "nowrap"}, fmtFechaHora(new Date(x.fecha))), el("td", {class: "nowrap"}, x.por), el("td", {}, x.detalle))))))
      : vacio("Todavía no se ha administrado nada desde la pantalla."), {clase: "sin-relleno"}));
}

/* ---------- banderas (dirección) ---------- */
const COLORES_BANDERA = [["info", "Azul"], ["morado", "Morado"], ["alerta", "Ámbar"], ["mal", "Rojo"], ["bien", "Verde"]];

function seccionBanderas(c) {
  const banderas = CATALOGO.banderas || [];
  const usos = n => CATALOGO.actividades.filter(a => banderasDe(a).includes(n)).length;
  const mover = (i, d) => { const orden = banderas.map(b => b.nombre); [orden[i], orden[i + d]] = [orden[i + d], orden[i]]; administrar("PUT", "banderas/orden", {nombres: orden}, "Orden guardado"); };
  c.append(tarjeta("Banderas", "Marcas para distinguir actividades (regulatoria, SOX, afecta la nómina…). Se ponen al editar cada actividad y se filtran en Procesos y Alertas",
    el("div", {class: "formulario"},
      banderas.length ? el("ul", {class: "lista-orden"}, banderas.map((b, i) => el("li", {},
        etiqueta(b.nombre, b.color), el("span", {class: "gris"}, b.descripcion || "Sin descripción"), el("span", {class: "espacio"}),
        el("span", {class: "gris nowrap"}, plural(usos(b.nombre), "actividad", "actividades")),
        el("button", {class: "icono-boton", title: "Subir", disabled: i === 0 ? true : null, onclick: () => mover(i, -1)}, icono("subir", 2, 15)),
        el("button", {class: "icono-boton", title: "Bajar", disabled: i === banderas.length - 1 ? true : null, onclick: () => mover(i, 1)}, icono("abajo", 2, 15)),
        el("button", {class: "boton chico", onclick: () => banderaModal(b, usos(b.nombre))}, "Editar"))))
        : vacio("Todavía no hay banderas. Crea las que pidan las líderes; la criticidad alta ya sale como «Crítica».")),
    {accion: el("button", {class: "boton primario", onclick: () => banderaModal(null, 0)}, icono("nuevo", 2, 15), "Nueva bandera")}));
}

function banderaModal(b, usos) {
  const datos = {nombre: b?.nombre || "", descripcion: b?.descripcion || "", color: b?.color || "info"};
  const muestra = el("span", {});
  const pintar = () => muestra.replaceChildren(etiqueta(datos.nombre || "Bandera", datos.color));
  pintar();
  modal(b ? `Bandera ${b.nombre}` : "Nueva bandera", b ? (usos ? `La tienen ${plural(usos, "actividad", "actividades")}; renombrarla las actualiza` : "Ninguna actividad la tiene todavía")
    : "Luego se marca en cada actividad que la lleve (Editar actividad)", el("div", {class: "formulario"},
    el("div", {class: "rejilla-campos"},
      campo("Nombre", el("input", {type: "text", maxlength: 60, value: datos.nombre, placeholder: "Ej.: Regulatoria", oninput: e => { datos.nombre = e.target.value.trim(); pintar(); }})),
      campo("Color", selector(COLORES_BANDERA, datos.color, v => { datos.color = v; pintar(); }))),
    campo("Qué significa", el("input", {type: "text", maxlength: 500, value: datos.descripcion, placeholder: "Ej.: La exige la Superintendencia Financiera", oninput: e => { datos.descripcion = e.target.value.trim(); }})),
    el("div", {class: "campo"}, el("span", {}, "Así se ve"), muestra)), cerrar => [
    b ? el("button", {class: "boton texto", onclick: async () => {
      if (await administrar("DELETE", `banderas/${encodeURIComponent(b.nombre)}`, null, usos ? `Bandera borrada y quitada de ${plural(usos, "actividad", "actividades")}` : "Bandera borrada")) cerrar();
    }}, usos ? `Borrar (se quita de ${plural(usos, "actividad", "actividades")})` : "Borrar") : null,
    el("button", {class: "boton", onclick: cerrar}, "Cancelar"),
    el("button", {class: "boton primario", onclick: async () => {
      if (!datos.nombre) return aviso("Escribe el nombre");
      const r = b ? await administrar("PUT", `banderas/${encodeURIComponent(b.nombre)}`, datos, "Bandera guardada") : await administrar("POST", "banderas", datos, "Bandera creada");
      if (r) cerrar();
    }}, b ? "Guardar" : "Crear")]);
}
