"""
PROYECTO:       29_Empleados_Control - Control de Procesos Empleados
SCRIPT:         actividades_adicionales.py
DESARROLLADOR:  Ángel Ramos
ÁREA:           Seguros de Empleados
CREADO:         2026-12-22
MODIFICADO:     2026-12-22
VERSIÓN:        1.0.0
DESCRIPCIÓN:    Suma al catálogo las actividades en letra roja de "Actividades Empleados.xlsx" que no estaban entre las 32
                priorizadas (columna Parametrizado = No). Llevan código desde A101 para no chocar con las que se crean en
                la aplicación (A033, A034...). La fecha de entrega sale de la periodicidad del Excel y queda "por confirmar"
                hasta que la líder la revise en la aplicación. Las de Comunicaciones (SAC) van "según cronograma" o
                "según campaña", sin día fijo, y quedan por fuera hasta que digan la fecha.
ENTRADAS:       Insumos/Actividades Empleados.xlsx (o la ruta que se pase como argumento); mvp/js/datos/catalogo.js
SALIDAS:        mvp/js/datos/catalogo.js con las adicionales; Logs/catalogo.log
DEPENDENCIAS:   openpyxl
USO:            python scripts/actividades_adicionales.py ["ruta de Actividades Empleados.xlsx"]
                generar_catalogo.py también las suma si el Excel está en Insumos.
"""
import json
import re
import sys
from datetime import datetime
from pathlib import Path

from openpyxl import load_workbook

from checklist_priorizado import MIN_CELDAS_ROJAS, RAIZ, es_roja, limpiar, oracion, personas, pista_de_fecha, sin_tildes

EXCEL = RAIZ / "Insumos" / "Actividades Empleados.xlsx"
CATALOGO = RAIZ / "mvp" / "js" / "datos" / "catalogo.js"
LOG = RAIZ / "Logs" / "catalogo.log"
PRIMER_CODIGO = 101

RAMOS = {"AUTOS": "Autos", "SALUD": "Salud", "HOGAR VOL": "Hogar voluntario", "VIDA VOLV": "Vida voluntaria",
         "AUXILIOS": "Auxilios de salud", "PATRONALES": "Patronales", "BICICLETAS": "Bicicletas",
         "VIDA Y HOGAR DEUDOR": "Vida y hogar deudor", "SERVICIO ODONT.": "Servicio odontológico",
         "SERVICIO EXEQUIAL": "Servicio exequial", "ASIS. MEDICA DOMICI.": "Asistencia médica domiciliaria",
         "SINIESTROS": "Siniestros"}
# las hojas de Servicio al Cliente; las demás son de Operativa
SERVICIO_AL_CLIENTE = {"SINIESTROS", "SAC"}
LIDER_SERVICIO_AL_CLIENTE = "Clara Inés Escobar"
# las de Comunicaciones (SAC) van según cronograma o campaña: quedan por fuera hasta que Clara diga las fechas (22 dic)
SIN_FECHA_FIJA = {"SAC"}
# en el Excel van abreviados o mal escritos; en la aplicación cada persona está con su nombre completo
NOMBRES = {"nelson agdelo": "Nelson Agudelo", "lizeth gomez": "Lizeth Johana Gomez Gomez", "lizeth": "Lizeth Johana Gomez Gomez",
           "carolaine pulido": "Carolaine Pulido Ramirez", "carolaine": "Carolaine Pulido Ramirez",
           "silvana pinta (gestor soluciones konecta)": "Yehimy Silvana Pinta Fernandez",
           "clara escobar gomez": "Clara Inés Escobar"}
# filas del Excel que llegaron incompletas o corridas una columna: lo que les falta, por (hoja, comienzo de la actividad)
ARREGLOS = {
    ("AUTOS", "reporte facturacion de filiales externas"): {"responsables": ["Isabel Vidales"], "backup": "Juliana Zapata"},
    ("AUTOS", "informe de beneficio nequi"): {"responsables": ["Isabel Vidales"], "backup": "Juliana Zapata", "corrida": True},
}
DIAS = {"lunes": 1, "martes": 2, "miercoles": 3, "jueves": 4, "viernes": 5}
SEMANAS = {"primera": (1, 7), "segunda": (8, 14), "tercera": (15, 21), "cuarta": (22, 31), "ultima": (22, 31)}
ETIQUETAS = {"diario": "Diaria", "semanal": "Semanal", "quincenal": "Quincenal", "mensual": "Mensual", "anual": "Anual"}


def nombre(persona):
    return NOMBRES.get(sin_tildes(persona), persona)


def regla_de(periodicidad, pista):
    """La regla de fechas que se lee en la periodicidad del Excel ("Mensual /Segunda semana del mes") o en la ventana que
    trae el nombre de la actividad ("primera semana 1 - 6"); si no dice día, a fin de mes."""
    texto = sin_tildes(periodicidad)
    if texto.startswith("diario"):
        return {"tipo": "diario"}
    if texto.startswith("semanal"):
        return {"tipo": "semanal", "dias": [n for dia, n in DIAS.items() if dia in texto] or [5]}
    if texto.startswith("quincenal"):
        # como los otros reportes de novedades quincenales (A021, A027): entregas el 15 y el 30
        return {"tipo": "quincenal", "cortes": [[1, 15], [16, 30]]}
    if "primer dia habil" in texto:
        return {"tipo": "mensual", "desde": 1, "hasta": 1, "habil": True}
    if dias := re.search(r"primeros (\d{1,2}) dias habiles", texto):
        return {"tipo": "mensual", "desde": 1, "hasta": int(dias[1]), "habil": True}
    if "segunda quincena" in texto:
        return {"tipo": "mensual", "desde": 16, "hasta": 31}
    if semana := next((rango for clave, rango in SEMANAS.items() if f"{clave} semana" in texto), None):
        return {"tipo": "mensual", "desde": semana[0], "hasta": semana[1]}
    desde, hasta = pista or (1, 31)
    return {"tipo": "mensual", "desde": desde, "hasta": hasta}


def explicacion(regla):
    if regla["tipo"] == "diario":
        return "todos los días hábiles"
    if regla["tipo"] == "semanal":
        return "cada " + " y ".join(d for d, n in DIAS.items() if n in regla["dias"]).replace("miercoles", "miércoles")
    if regla["tipo"] == "quincenal":
        return "entregas el 15 y el 30"
    dia = " hábil" if regla.get("habil") else ""
    return f"del día{dia} {regla['desde']} al {regla['hasta']}" if regla["desde"] != regla["hasta"] else f"el día{dia} {regla['desde']}"


def leer(ruta):
    """Filas en rojo con Parametrizado = No; devuelve (actividades del catálogo sin código, filas que quedaron por fuera)."""
    libro = load_workbook(ruta)
    actividades, fuera = [], []
    for hoja in libro.worksheets:
        titulo = limpiar(hoja.title).upper()
        encabezado = [sin_tildes(limpiar(c.value)) for c in hoja[1]]

        def columna(fila, *claves):
            for i, campo in enumerate(encabezado):
                if any(campo.startswith(clave) for clave in claves):
                    return limpiar(fila[i].value)
            return ""

        for fila in hoja.iter_rows(min_row=2):
            if sum(es_roja(c) for c in fila) < MIN_CELDAS_ROJAS or sin_tildes(columna(fila, "parametrizado")) != "no":
                continue
            original = columna(fila, "actividad")
            periodicidad = columna(fila, "periodicidad")
            if titulo in SIN_FECHA_FIJA or sin_tildes(periodicidad).startswith("segun"):
                fuera.append(f"{hoja.title} fila {fila[0].row}: {original} ({periodicidad}, sin día fijo)")
                continue
            pista, sin_ventana = pista_de_fecha(original)
            arreglo = next((v for (h, inicio), v in ARREGLOS.items() if h == titulo and sin_tildes(original).startswith(inicio)), {})
            textos = {"insumo": columna(fila, "insumo"), "entregable": columna(fila, "entregable"),
                      "riesgos": columna(fila, "riesgos"), "obligacion": columna(fila, "obligacion"),
                      "factores": columna(fila, "factores"), "observaciones": columna(fila, "observaciones")}
            if arreglo.get("corrida"):
                # desde "Qué día del mes" todo quedó una columna a la izquierda
                textos = {"insumo": columna(fila, "que dia"), "entregable": columna(fila, "insumo"),
                          "riesgos": columna(fila, "observaciones"), "obligacion": columna(fila, "riesgos"),
                          "factores": columna(fila, "obligacion"), "observaciones": ""}
            responsables = arreglo.get("responsables") or [nombre(p) for p in personas(columna(fila, "nombre"))]
            suplentes = [nombre(p) for p in personas(columna(fila, "suplente"))]
            regla = regla_de(periodicidad, pista)
            actividades.append({
                "ramo": RAMOS.get(titulo, oracion(hoja.title.lower())),
                "proceso": oracion(re.split(r"\s*-\s*", columna(fila, "proceso"), maxsplit=1)[-1]),
                "actividad": oracion(sin_ventana),
                "periodicidad": ETIQUETAS[regla["tipo"]],
                "regla": regla,
                "fechaPorConfirmar": True,
                "comentarioFecha": f"Del Excel: «{periodicidad or 'sin periodicidad'}» → {explicacion(regla)}. Falta que la líder la confirme.",
                "insumo": oracion(textos["insumo"]), "entregable": oracion(textos["entregable"]),
                "responsables": responsables,
                "backup": arreglo.get("backup") or next((s for s in suplentes if s not in responsables), ""),
                "coordinacion": "Servicio al Cliente" if titulo in SERVICIO_AL_CLIENTE else "Operativa",
                "filial": "Empleados",
                "aseguradora": columna(fila, "aseguradora", "prestador"),
                "observaciones": oracion(textos["observaciones"]), "riesgos": textos["riesgos"],
                "obligacion": oracion(textos["obligacion"]), "factores": oracion(textos["factores"]),
            })
    return actividades, fuera


def adicionales(ruta=EXCEL):
    """Las adicionales con su código (A101, A102...), en el orden del Excel; vacío si el Excel no está."""
    if not Path(ruta).exists():
        return [], []
    actividades, fuera = leer(ruta)
    return [{"id": f"A{PRIMER_CODIGO + n}", **a} for n, a in enumerate(actividades)], fuera


def main():
    ruta = Path(sys.argv[1]) if len(sys.argv) > 1 else EXCEL
    if not ruta.exists():
        sys.exit(f"No encuentro {ruta}")
    nuevas, fuera = adicionales(ruta)
    texto = CATALOGO.read_text(encoding="utf-8")
    catalogo = json.loads(texto[texto.index("{"):texto.rindex("}") + 1])
    # las priorizadas se quedan como están; las adicionales se reemplazan completas para poder correrlo varias veces
    catalogo["actividades"] = [a for a in catalogo["actividades"] if int(a["id"][1:]) < PRIMER_CODIGO] + nuevas
    # importar-catalogo solo agrega la coordinación si no existe: en el servidor ya está, en la demo hace falta
    if any(a["coordinacion"] == "Servicio al Cliente" for a in nuevas):
        catalogo["lideres"].setdefault("Servicio al Cliente", LIDER_SERVICIO_AL_CLIENTE)
    CATALOGO.write_text("(window.ESPACIOS = window.ESPACIOS || []).push(" + json.dumps(catalogo, ensure_ascii=False, indent=1) + ");\n",
                        encoding="utf-8")
    resumen = f"{len(nuevas)} actividades adicionales de {ruta.name} (A{PRIMER_CODIGO}-A{PRIMER_CODIGO + len(nuevas) - 1}), {len(fuera)} sin día fijo por fuera"
    LOG.parent.mkdir(exist_ok=True)
    with LOG.open("a", encoding="utf-8") as log:
        log.write(f"{datetime.now():%Y-%m-%d %H:%M:%S} {resumen}\n")
    print(resumen)
    for linea in fuera:
        print("  por fuera:", linea)


if __name__ == "__main__":
    main()
