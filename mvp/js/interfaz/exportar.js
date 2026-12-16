/* Descargas: archivo genérico, tablas a CSV (punto y coma, con BOM para que Excel lea las tildes) y datos de la app en JSON. */
"use strict";

function descargarArchivo(nombre, contenido, tipo) {
  const enlace = el("a", {href: URL.createObjectURL(new Blob([contenido], {type: tipo})), download: nombre});
  document.body.append(enlace); enlace.click(); enlace.remove();
}

function descargarCsv(nombre, encabezados, filas) {
  const celda = v => `"${String(v ?? "").replace(/"/g, '""')}"`;
  descargarArchivo(nombre, "﻿" + [encabezados, ...filas].map(f => f.map(celda).join(";")).join("\r\n"), "text/csv;charset=utf-8");
}

/* datos guardados de la app (cumplimientos, ajustes, correos y avisos) para el envío automático de alertas */
const descargarDatos = estado => descargarArchivo("control_procesos_datos.json", JSON.stringify(estado), "application/json");
