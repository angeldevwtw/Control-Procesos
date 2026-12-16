/* Configuración: reglas de escalamiento y meta, actividades pendientes de definir, roles y usuarios, y el asistente. */
"use strict";

function seccionEscalamiento(c) {
  const e = APP.estado.escalamiento, puedeEditar = puede(APP.usuario, "usuarios");
  const dias = [0, 1, 2, 3, 4, 5, 7, 10].map(n => [n, n ? fmtDias(n) : "El mismo día"]);
  const guardarRegla = (clave, valor) => { cambiarReglaGeneral(APP.estado, clave, valor); guardar(); refrescar(); aviso("Regla de escalamiento guardada"); };
  const ajustadas = CATALOGO.actividades.filter(a => APP.estado.ajustes[a.id]?.escalamiento);
  c.append(tarjeta("Regla general de escalamiento", "Aplica a todas las actividades salvo las que tengan un ajuste propio",
    el("div", {}, el("div", {class: "escalera estatica"},
      el("div", {class: "escalon"}, el("div", {class: "escalon-tit"}, "1 · Analista"), el("div", {class: "escalon-det"}, "Recibe la alerta el día que vence y cada día que siga sin marcar")),
      el("div", {class: "escalon alerta"}, el("div", {class: "escalon-tit"}, "2 · Líder de la coordinación"),
        campo("Le llega después de", selector(dias, e.lider, v => guardarRegla("lider", v), null, {disabled: !puedeEditar})), el("div", {class: "escalon-det"}, "de atraso")),
      el("div", {class: "escalon mal"}, el("div", {class: "escalon-tit"}, "3 · Dirección"),
        campo("Le llega después de", selector(dias.filter(([n]) => n > e.lider), e.direccion, v => guardarRegla("direccion", v), null, {disabled: !puedeEditar})), el("div", {class: "escalon-det"}, "de atraso"))),
    el("div", {class: "rejilla-campos"},
      campo("Meta de cumplimiento a tiempo", selector([.85, .9, .95, .98].map(v => [v, fmtPct(v, 0)]), APP.estado.meta, v => { cambiarMeta(APP.estado, v); guardar(); refrescar(); }, null, {disabled: !puedeEditar}))),
    puedeEditar ? null : el("p", {class: "nota"}, "Solo la dirección cambia la regla general; el líder puede ajustar actividades puntuales desde su trazabilidad."),
    ajustadas.length ? el("p", {class: "nota"}, `${plural(ajustadas.length, "actividad tiene", "actividades tienen")} un ajuste propio: ${ajustadas.map(a => `${a.ramo} · ${a.proceso}`).join("; ")}.`) : null)));
}

function seccionPorDefinir(c) {
  const visibles = actividadesVisibles();
  const pendientes = visibles.filter(a => a.regla.tipo === "anual" || a.regla.tipo === "evento" || a.fechaPorConfirmar);
  const fila = a => el("tr", {class: "clic", onclick: () => abrirTrazabilidad(a.id)},
    el("td", {}, a.ramo), el("td", {}, el("div", {class: "act-tit"}, a.proceso), el("div", {class: "act-sub"}, a.actividad)), el("td", {}, a.periodicidad),
    el("td", {}, describirRegla(reglaDe(APP.estado, a)), a.fechaPorConfirmar ? [" ", etiqueta("Por confirmar", "alerta")] : null));
  c.append(tarjeta("Actividades por completar", `${plural(pendientes.length, "actividad", "actividades")} sin fecha de entrega confirmada: se preguntan en «Entregas/Fechas de entrega - actividades priorizadas.xlsx». Las anuales necesitan además el mes; clic en una para definirlo`,
    el("div", {class: "envoltura-tabla"}, el("table", {class: "tabla"},
      el("thead", {}, el("tr", {}, ["Ramo", "Proceso y actividad", "En el check list", "Fecha de entrega actual"].map(t => el("th", {}, t)))),
      el("tbody", {}, pendientes.map(fila)))), {clase: "sin-relleno"}));
}

function seccionRoles(c) {
  const permisos = Object.keys(PERMISOS);
  c.append(tarjeta("Roles y permisos", null, el("div", {class: "envoltura-tabla"}, el("table", {class: "tabla"},
    el("thead", {}, el("tr", {}, el("th", {}, "Permiso"), Object.values(ROLES).map(r => el("th", {class: "centro"}, r.nombre)))),
    el("tbody", {}, permisos.map(p => el("tr", {}, el("td", {}, PERMISOS[p]),
      Object.values(ROLES).map(r => el("td", {class: "centro"}, r.permisos.includes(p) ? el("span", {class: "bien-texto"}, icono("check", 2.5, 16)) : el("span", {class: "gris"}, "—")))))))), {clase: "sin-relleno"}));
}

const MODOS_ENVIO = {apagado: "Apagado", simulacro: "Simulacro: arma los correos y no los envía", envio: "Envío real"};
const CLASE_RESULTADO = {Enviado: "bien", Simulacro: "info", "Sin correo": "alerta", Error: "mal"};

/* con servidor el envío lo hace la aplicación sola; aquí se ve cómo está y lo último que salió */
function seccionEnvioServidor(c) {
  const f = APP.config;
  if (f.envios === undefined) {
    f.envios = null;
    pedir("GET", rutaEspacio("envios")).then(d => { f.envios = d; }).catch(e => { f.envios = {error: e.message}; }).finally(refrescar);
  }
  const d = f.envios;
  if (!d || d.error) return c.append(tarjeta("Envío automático de alertas", null, el("p", {class: "nota"}, d ? `No se pudo leer: ${d.error}` : "Cargando…")));
  c.append(tarjeta("Envío automático de alertas", `Lo hace el servidor cada día hábil desde las ${d.hora}, con las mismas reglas de esta pantalla`,
    el("div", {class: "envio-auto"},
      el("div", {},
        el("p", {class: "sin-margen"}, "Modo: ", el("b", {}, MODOS_ENVIO[d.modo] || d.modo), d.prueba ? " · todo va al correo de prueba" : ""),
        d.modo === "envio" ? el("p", {class: "sin-margen"}, "Sale por: ", el("b", {}, d.canal)) : "",
        d.faltan.length ? el("p", {class: "sin-margen nota alerta-texto"}, `Para enviar falta configurar en el servidor: ${d.faltan.join(", ")}. Mientras tanto no sale nada.`) : ""),
      el("ul", {class: "pasos"},
        el("li", {}, el("b", {}, "Reporte diario"), el("div", {class: "nota"}, `A cada líder y a la dirección si tiene algo vencido, por vencer en 2 días hábiles o en riesgo.${d.analistas ? " A cada analista, su lista del día en orden de prioridad: vencidas, devueltas, vencen hoy y próximos días, primero las de criticidad alta." : ""}`)),
        el("li", {}, el("b", {}, "Reporte para directivos"), el("div", {class: "nota"}, "El mensual el primer día hábil del mes y el semanal el primer día hábil de la semana.")),
        el("li", {}, el("b", {}, "Aviso de ausencia"), el("div", {class: "nota"}, "A quien recibe las tareas, el primer día hábil de la ausencia. Al enviarse queda como avisado."))),
      el("p", {class: "nota"}, "El correo de cada persona se registra en Equipo; sin correo no le llega nada."))));
  tarjetaPruebaEnvio(c, d);
  const filas = d.historial.filter(x => x.destinatario !== "(todos)" || !d.historial.some(y => y !== x && y.fechaHora.slice(0, 10) === x.fechaHora.slice(0, 10) && y.destinatario !== "(todos)"));
  c.append(tarjeta("Lo último que salió", "Cada correo queda registrado; los días sin nada que avisar solo se ve la ejecución", el("div", {class: "envoltura-tabla"}, el("table", {class: "tabla"},
    el("thead", {}, el("tr", {}, ["Fecha", "Para", "Correo", "Resultado"].map(t => el("th", {}, t)))),
    el("tbody", {}, filas.length ? filas.map(x => el("tr", {},
      el("td", {}, fmtFechaHora(x.fechaHora)),
      el("td", {}, x.destinatario === "(todos)" ? el("span", {class: "gris"}, "Envío del día") : x.destinatario, el("div", {class: "nota"}, x.rol)),
      el("td", {}, x.asunto, x.detalle ? el("div", {class: "nota"}, x.detalle) : null),
      el("td", {}, x.destinatario === "(todos)" ? x.resultado : chip(x.resultado, CLASE_RESULTADO[x.resultado] || "")))) :
      el("tr", {}, el("td", {colspan: 4, class: "gris"}, "Todavía no ha salido nada"))))), {clase: "sin-relleno"}));
}

/* un correo corto por la misma vía del envío del día: comprueba la configuración sin esperar a las 7:00 */
function tarjetaPruebaEnvio(c, d) {
  const f = APP.config;
  const para = el("input", {type: "email", value: f.paraPrueba ?? d.miCorreo, placeholder: "correo@empresa.com", "aria-label": "Correo para la prueba",
    oninput: e => { f.paraPrueba = e.target.value; }});
  const r = f.pruebaEnvio;
  const enviar = el("button", {class: "boton", disabled: d.modo === "apagado" ? true : null, onclick: async () => {
    enviar.disabled = true;
    enviar.textContent = "Enviando…";
    try {
      f.pruebaEnvio = await pedir("POST", rutaEspacio("envios/prueba"), {para: para.value.trim()});
      aviso(f.pruebaEnvio.resultado === "Error" ? "La prueba falló: mira el detalle" : "Prueba enviada");
    } catch (e) {
      f.pruebaEnvio = {resultado: "Error", detalle: e.message};
    }
    f.envios = undefined;
    refrescar();
  }}, icono("correo", 2, 15), "Enviar prueba");
  const texto = {
    apagado: "El envío está apagado: no se puede probar.",
    simulacro: "En simulacro no sale: queda como .eml en el servidor para abrirlo con Outlook.",
    envio: `Sale de verdad, por ${d.canal}.`,
  }[d.modo] || "";
  c.append(tarjeta("Probar el envío", "Un correo corto por la misma vía del envío del día. Queda en el historial",
    el("div", {class: "formulario"},
      el("p", {class: "nota"}, texto),
      el("div", {class: "fila-agregar"}, para, enviar),
      r ? el("p", {}, chip(r.resultado, CLASE_RESULTADO[r.resultado] || ""), " ", r.resultado === "Error" ? r.detalle : (r.detalle || `a ${r.para}`)) : "")));
}

function seccionEnvio(c) {
  if (CON_SERVIDOR) return seccionEnvioServidor(c);
  const paso = (n, titulo, ...cuerpo) => el("li", {}, el("b", {}, `${n}. ${titulo}`), el("div", {class: "nota"}, ...cuerpo));
  c.append(tarjeta("Envío automático de alertas", "Cada mañana un script en el equipo del líder arma los resúmenes y los envía desde su Outlook",
    el("div", {class: "envio-auto"},
      el("ol", {class: "pasos"},
        paso(1, "Quién recibe", "El resumen de lo escalado a cada líder (su coordinación) y a la dirección. A los analistas se puede activar en la configuración del script."),
        paso(2, "De dónde salen los datos", "Mientras la herramienta guarde los datos en el navegador, exporta el archivo de datos y apúntalo en ",
          el("code", {}, "automatizacion/config.json"), " (fuente \"archivo\"). En la versión con base de datos el script los lee solo."),
        paso(3, "Cómo se prueba", "Modo simulacro (solo vista previa), luego borrador (quedan en Borradores de Outlook) y por último envío."),
        paso(4, "Cómo se programa", "Ejecuta ", el("code", {}, "PROGRAMAR ENVIO DIARIO.bat"), ": de lunes a viernes a las 7:00 a.m.; los festivos se saltan y no se envía dos veces el mismo día.")),
      el("div", {class: "acciones"}, el("button", {class: "boton primario", onclick: () => { descargarDatos(APP.estado); aviso("Datos exportados: control_procesos_datos.json"); }},
        icono("bajar", 2, 16), "Exportar datos para el envío")))));
}

/* con servidor el modelo lo define la configuración del servidor: aquí se ve cuál es y la dirección lo prueba */
function seccionAsistenteServidor(c) {
  const cfg = configAsistente();
  const probar = async boton => {
    boton.disabled = true; boton.textContent = "Probando…";
    try { aviso(`Conexión correcta: respondió ${await probarModelo(cfg)}`); } catch (e) { aviso(e.message); }
    boton.disabled = false; boton.textContent = "Probar conexión";
  };
  c.append(tarjeta("Asistente", "Cómo responde el chat",
    el("div", {class: "formulario asistente-config"},
      cfg.usarModelo
        ? el("p", {}, "Responde con ", el("b", {}, cfg.modelo), ", el modelo aprobado configurado en el servidor. Si falla o se llega al límite de consultas, contesta con reglas y lo avisa.")
        : el("p", {}, el("b", {}, "Responde con reglas fijas."), " Todavía no hay un modelo de lenguaje aprobado configurado en el servidor; el chat igual contesta las preguntas de cumplimiento, vencimientos, ausencias y responsables."),
      el("p", {class: "nota"}, "El modelo no ve la base: solo lo que devuelven las consultas de abajo, ya filtradas por el rol de quien pregunta. ",
        "La llave queda en el servidor y nunca llega al navegador; cada persona tiene un límite de consultas por hora."),
      cfg.usarModelo && puede(APP.usuario, "usuarios") ? el("div", {class: "acciones"}, el("button", {class: "boton primario", onclick: e => probar(e.currentTarget)}, "Probar conexión")) : "")));
  tarjetaReglasModelo(c);
}

function tarjetaReglasModelo(c) {
  c.append(tarjeta("Reglas que sigue el modelo", "Se envían al inicio de cada conversación; el modelo solo ve lo que devuelven las consultas, ya filtradas por el rol",
    el("div", {}, el("pre", {class: "reglas-modelo"}, instruccionesComunes(APP.usuario)),
      Object.entries(MODOS_ASISTENTE).map(([modo, m]) => [
        el("h4", {class: "sub-tit"}, `Modo ${m.nombre}`),
        el("pre", {class: "reglas-modelo"}, INSTRUCCIONES_MODO[modo]),
        el("p", {class: "nota"}, "Consultas: ", HERRAMIENTAS_DE_MODO[modo].map(n => el("code", {}, n)).flatMap((x, i) => i ? [", ", x] : [x]),
          ". Desde una gráfica (Preguntar) se suma ", el("code", {}, "consultar_grafica"), ".")]),
      el("h4", {class: "sub-tit"}, "Qué hace cada consulta"),
      el("ul", {class: "lista-consultas"}, HERRAMIENTAS.map(h => el("li", {}, el("code", {}, h.nombre), " — ", h.descripcion))))));
}

function seccionAsistente(c) {
  if (CON_SERVIDOR) return seccionAsistenteServidor(c);
  const cfg = configAsistente(), f = APP.config;
  const cambiar = cambios => { guardarConfigAsistente(cambios); refrescar(); };
  const modelos = f.modelos || [{id: cfg.modelo, nombre: cfg.modelo}];
  const cargarModelos = async () => {
    try { f.modelos = await modelosGratuitos(); refrescar(); aviso(`${f.modelos.length} modelos gratuitos con herramientas`); }
    catch (e) { aviso(e.message); }
  };
  const probar = async boton => {
    boton.disabled = true; boton.textContent = "Probando…";
    try { aviso(`Conexión correcta con ${await probarModelo(configAsistente())}`); } catch (e) { aviso(e.message); }
    boton.disabled = false; boton.textContent = "Probar conexión";
  };
  c.append(tarjeta("Asistente", "Cómo responde el chat: con reglas fijas o con un modelo de lenguaje gratuito de OpenRouter",
    el("div", {class: "formulario asistente-config"},
      campo("Responder con", segmento([[false, "Reglas"], [true, "Modelo (OpenRouter)"]], cfg.usarModelo, v => cambiar({usarModelo: v}))),
      el("div", {class: "rejilla-campos"},
        campo(cfg.llaveDelArchivo ? "Llave de OpenRouter (tomada de asistente.local.js)" : "Llave de OpenRouter", el("input", {type: "password",
          value: cfg.llaveDelArchivo ? "" : cfg.llave, placeholder: cfg.llaveDelArchivo ? "Usando la del archivo; pega otra para reemplazarla" : "sk-or-v1-…", autocomplete: "off",
          onchange: e => { guardarConfigAsistente({llave: e.target.value.trim()}); aviso("Llave guardada en este navegador"); }})),
        campo("Modelo", selector(modelos.some(m => m.id === cfg.modelo) ? modelos.map(m => [m.id, m.nombre]) : [[cfg.modelo, cfg.modelo], ...modelos.map(m => [m.id, m.nombre])],
          cfg.modelo, v => cambiar({modelo: v})))),
      el("div", {class: "acciones"},
        el("button", {class: "boton", onclick: cargarModelos}, "Cargar modelos gratuitos"),
        el("button", {class: "boton primario", onclick: e => probar(e.currentTarget)}, "Probar conexión")),
      el("p", {class: "nota"}, "La llave se crea gratis en openrouter.ai/keys. Puedes pegarla aquí (queda solo en este navegador) o dejarla en asistente.local.js, junto a la carpeta mvp; ninguna de las dos va en los datos exportados ni en el .zip. ",
        "Los modelos gratuitos tienen límite de uso (unas 20 preguntas por minuto y 50 al día sin saldo) y sus proveedores pueden guardar lo que se les envía: ",
        "úsalo solo con los datos de la demo. Si el modelo falla, el chat contesta con reglas y lo avisa."))));
  tarjetaReglasModelo(c);
}

function vistaConfig(c) {
  const f = APP.config;
  tituloPagina(c, "Configuración", "Reglas de escalamiento, actividades por completar, equipo, coordinaciones, filiales y banderas");
  const direccion = puede(APP.usuario, "usuarios");
  const secciones = [["escalamiento", "Escalamiento y meta"], ["pendientes", "Por completar"], ["equipo", "Equipo"],
    ...(direccion && CON_SERVIDOR ? [["estructura", "Coordinaciones y filiales"], ["banderas", "Banderas"]] : []),
    ...(direccion ? [["roles", "Roles"], ["envio", "Envío automático"]] : []), ...(direccion && CON_SERVIDOR ? [["historial", "Historial"]] : []), ["asistente", "Asistente"]];
  if (!secciones.some(([k]) => k === f.seccion)) f.seccion = "escalamiento";
  c.append(el("div", {class: "pestanas"}, secciones.map(([k, t]) => el("button", {"aria-selected": String(f.seccion === k), onclick: () => { f.seccion = k; refrescar(); }}, t))));
  ({escalamiento: seccionEscalamiento, pendientes: seccionPorDefinir, equipo: seccionEquipo, estructura: seccionEstructura, banderas: seccionBanderas, roles: seccionRoles, envio: seccionEnvio,
    historial: seccionHistorial, asistente: seccionAsistente}[f.seccion] || seccionEscalamiento)(c);
}
