(window.ESPACIOS = window.ESPACIOS || []).push({
 "espacio": "co-grupo-cibest-bancolombia-empleados",
 "contexto": {
  "pais": "Colombia",
  "grupo": "Grupo Cibest",
  "empresa": "Bancolombia",
  "proyecto": "Empleados"
 },
 "filiales": [
  "Empleados",
  "Sufi",
  "Leasing",
  "Bancolombia"
 ],
 "lideres": {
  "Operativa": "Juliana Zapata"
 },
 "actividades": [
  {
   "id": "A001",
   "ramo": "Autos",
   "proceso": "Facturación",
   "actividad": "Revision de aplicación de Beneficio del empleado",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 5,
    "hasta": 15
   },
   "fechaPorConfirmar": false,
   "comentarioFecha": "Respuesta del 9 dic: «Revision de aplicación de Beneficio del empleado (mensual 05-15)» → del 5 al 15",
   "insumo": "Base de control columna beneficio aplicado",
   "entregable": "Confirmación aplicación beneficio",
   "responsables": [
    "Isabel Vidales"
   ],
   "backup": "Juliana Zapata",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "",
   "observaciones": "",
   "riesgos": "1. No aplicación del beneficio que da el banco a sus empleados. 2. Cobro errado de la póliza. 3. PQRS asociadas al cobro errado de las pólizas.",
   "obligacion": "Si, por OS punto 2.1",
   "factores": "Omisión del analista / Ausencia del responsable sin respaldo capacitado"
  },
  {
   "id": "A002",
   "ramo": "Autos",
   "proceso": "Facturación",
   "actividad": "Entrega de facturacion al Analista de facturacion",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 6,
    "hasta": 15
   },
   "fechaPorConfirmar": false,
   "comentarioFecha": "Respuesta del 9 dic: «Entrega de facturacion al Analista de facturacion (mensual 06-15)» → del 6 al 15",
   "insumo": "Facturacion recibida aseguradora y verificada",
   "entregable": "Archivo Excel con la estructura de precobro. Facturas y notas crédito en formato PDF. Archivos XML correspondientes,",
   "responsables": [
    "Isabel Vidales"
   ],
   "backup": "Juliana Zapata",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "",
   "observaciones": "La entrega debe realizarse antes de la entrega de facturacion al Banco según cronograma",
   "riesgos": "1. Mora con los pagos a las asguradoras. 2. PQRS por demoras en el envío de las cuentas de cobro a los empleados 3. Cartera de exfuncionarios",
   "obligacion": "Si, por OS punto 2.1",
   "factores": "Novedades con el sistema de facturación de la aseguradora / Información que llega tarde por parte de la aseguradora / tiempo insuficiente para la entrega"
  },
  {
   "id": "A003",
   "ramo": "Autos",
   "proceso": "Informes",
   "actividad": "Reporte de Beneficio 9154 al área de nómina",
   "periodicidad": "Reporte de Beneficio 9154 al área de nómina (segunda semana mes x cronograma)",
   "regla": {
    "tipo": "mensual",
    "desde": 12,
    "hasta": 16
   },
   "fechaPorConfirmar": false,
   "comentarioFecha": "Respuesta del 9 dic: «Reporte de Beneficio 9154 al área de nómina (segunda semana mes x cronograma 12-16)» → del 12 al 16",
   "insumo": "Base de control se toman columnas para extraer beneficio",
   "entregable": "Archivo plano txt Reporte 9154",
   "responsables": [
    "Isabel Vidales"
   ],
   "backup": "Juliana Zapata",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "",
   "observaciones": "",
   "riesgos": "1. inconsistencias contables y tributarias / Impacto tributario sobre empleados y compañía 2. Reprocesos operativos de nómina 3. Inconformidad y reclamaciones de los empleados 4. Incumplimiento de políticas corporativas de beneficios",
   "obligacion": "En la OS está establecido: \"Aplicar las políticas de beneficios y modalidades de pago correspondientes a los productos adquiridos\"",
   "factores": "Omisión del analista / tiempo insuficiente para la entrega / Ausencia del responsable sin respaldo capacitado / Fallas en el aplicativo de transferencia WinSCP / No tener acceso al WinSCP"
  },
  {
   "id": "A004",
   "ramo": "Autos",
   "proceso": "Informes",
   "actividad": "Conciliación de vigentes",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 1,
    "hasta": 31
   },
   "fechaPorConfirmar": false,
   "comentarioFecha": "Respuesta del 9 dic: «Conciliación de vigentes (mensual en el transcurso del mes)» → en el transcurso del mes: vence a fin de mes",
   "insumo": "Informe de vigentes aseguradoras y base de control autos (macro)",
   "entregable": "Correo con los hallazgos a las aseguradoras",
   "responsables": [
    "Isabel Vidales"
   ],
   "backup": "Juliana Zapata",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "SURA/Mapfre/Allianz",
   "observaciones": "",
   "riesgos": "1. Vehículos sin cobertura / Demandas o reclamaciones por ausencia de cobertura no identificada oportunamente 2. Negociones en prestación de servicios y atención de siniestros 3. Errores en la información de la póliza 4. Pérdidas económicas para empleados y para el banco 5. Afectación reputacional frente a Bancolombia",
   "obligacion": "Si",
   "factores": "Omisión del analista / tiempo insuficiente para la entrega / Ausencia del responsable sin respaldo capacitado / No disponibilidad de bases actualizadas de las aseguradoras / Ausencia del responsable sin respaldo capacitado / Errores en la información suministrada por las aseguradoras"
  },
  {
   "id": "A005",
   "ramo": "Autos",
   "proceso": "Informes",
   "actividad": "Conciliación de beneficio",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 1,
    "hasta": 31
   },
   "fechaPorConfirmar": false,
   "comentarioFecha": "Respuesta del 9 dic: «Conciliación de beneficio (mensual en el transcurso del mes)» → en el transcurso del mes: vence a fin de mes",
   "insumo": "Base de control autos (macro)",
   "entregable": "Informe con hallazgos de conciliación",
   "responsables": [
    "Isabel Vidales"
   ],
   "backup": "Juliana Zapata",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "",
   "observaciones": "",
   "riesgos": "1. No aplicación del beneficio que da el banco a sus empleados. 2. Cobro errado de la póliza. 3. PQRS asociadas al cobro errado de las pólizas. 4. Aplicación de doble beneficio 5. Aplicación de beneficio a un vehículo que no cumple con las políticas del banco",
   "obligacion": "En la OS está establecido: \"Aplicar las políticas de beneficios y modalidades de pago correspondientes a los productos adquiridos\"",
   "factores": "Omisión del analista / tiempo insuficiente para la entrega / Ausencia del responsable sin respaldo capacitado"
  },
  {
   "id": "A006",
   "ramo": "Salud",
   "proceso": "Informes",
   "actividad": "Vigentes filiales externas",
   "periodicidad": "Vigentes filiales externas primera semana mes 1- 6",
   "regla": {
    "tipo": "mensual",
    "desde": 1,
    "hasta": 6
   },
   "fechaPorConfirmar": false,
   "comentarioFecha": "Respuesta del 9 dic: «Vigentes filiales externas primera semana mensual 1- 6» → del 1 al 6",
   "insumo": "Relacion de Facturas y Notas crédito y XML y base de control de salud",
   "entregable": "Correo con relación de vigentes por póliza",
   "responsables": [
    "Manuela Zuluaga",
    "Lorena Valencia"
   ],
   "backup": "",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "",
   "observaciones": "",
   "riesgos": "",
   "obligacion": "Si",
   "factores": "Omisión del analista / tiempo insuficiente para la entrega / Ausencia del responsable sin respaldo capacitado"
  },
  {
   "id": "A007",
   "ramo": "Salud",
   "proceso": "Informes",
   "actividad": "Novedades manuales de nómina",
   "periodicidad": "Novedades manuales de nómina primera semana mes 1- 4",
   "regla": {
    "tipo": "quincenal",
    "cortes": [
     [
      1,
      7
     ]
    ]
   },
   "fechaPorConfirmar": false,
   "comentarioFecha": "Respuesta del 9 dic: «Novedades manuales de nómina primera semana» → la primera semana: del 1 al 7",
   "insumo": "Base de control de salud y vigentes de aseguradora",
   "entregable": "Archivo plano txt Reporte (2137, 2138, 2135, 2134, 2252, 2015 y 9143)",
   "responsables": [
    "Manuela Zuluaga",
    "Lorena Valencia"
   ],
   "backup": "",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "",
   "observaciones": "Se entregan cuatro archivos divididos por: Novedad fija, ocasional, cancelaciones y aporte empleado",
   "riesgos": "1. inconsistencias contables y tributarias 2. Reprocesos operativos de nómina 3. Inconformidad y reclamaciones de los empleados",
   "obligacion": "Si",
   "factores": "Omisión del analista / tiempo insuficiente para la entrega / Ausencia del responsable sin respaldo capacitado / Fallas en el aplicativo de transferencia WinSCP / No tener acceso al WinSCP"
  },
  {
   "id": "A008",
   "ramo": "Salud",
   "proceso": "Facturación",
   "actividad": "Entrega de facturacion al Analista de facturacion",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 1,
    "hasta": 10
   },
   "fechaPorConfirmar": false,
   "comentarioFecha": "Respuesta del 9 dic: «Entrega de facturacion al Analista de facturacion mensual 1-10» → del 1 al 10",
   "insumo": "Facturacion recibida aseguradora y verificada",
   "entregable": "Archivo Excel con la estructura de precobro. Facturas y notas crédito en formato PDF. Archivos XML correspondientes.",
   "responsables": [
    "Manuela Zuluaga",
    "Lorena Valencia"
   ],
   "backup": "",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "",
   "observaciones": "",
   "riesgos": "1. inconsistencias contables y tributarias / Impacto tributario sobre empleados y compañía 2. Reprocesos operativos de nómina 3. Inconformidad y reclamaciones de los empleados 4. Incumplimiento de políticas corporativas de beneficios",
   "obligacion": "Si",
   "factores": "Novedades con el sistema de facturación de la aseguradora / Información que llega tarde por parte de la aseguradora / tiempo insuficiente para la entrega"
  },
  {
   "id": "A009",
   "ramo": "Salud",
   "proceso": "Facturación",
   "actividad": "Facturación filiales externas",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 1,
    "hasta": 7
   },
   "fechaPorConfirmar": false,
   "comentarioFecha": "Respuesta del 9 dic: «Facturación filiales externas mensual 1-7» → del 1 al 7",
   "insumo": "Relacion de Facturas y Notas crédito y XML y base de control de salud",
   "entregable": "Correo electrónico con Facturas, Notas crédito y XML",
   "responsables": [
    "Manuela Zuluaga",
    "Lorena Valencia"
   ],
   "backup": "",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "",
   "observaciones": "",
   "riesgos": "1. Mora con los pagos a las asguradoras. 2. PQRS por demoras en el envío de las cuentas de cobro a los empleados 3. Cartera de exfuncionarios",
   "obligacion": "Si",
   "factores": "Novedades con el sistema de facturación de la aseguradora / Información que llega tarde por parte de la aseguradora / tiempo insuficiente para la entrega"
  },
  {
   "id": "A010",
   "ramo": "Salud",
   "proceso": "Informes",
   "actividad": "Novedades manuales de nómina",
   "periodicidad": "Novedades manuales de nómina tercer semana del mes",
   "regla": {
    "tipo": "quincenal",
    "cortes": [
     [
      15,
      21
     ]
    ]
   },
   "fechaPorConfirmar": false,
   "comentarioFecha": "Del 15 al 21: «tercer semana del mes» del check list, confirmada el 9 dic",
   "insumo": "Base de control de salud y vigentes de aseguradora",
   "entregable": "Archivo plano txt Reporte (2137, 2138, 2135, 2134, 2252, 2015 y 9143)",
   "responsables": [
    "Manuela Zuluaga",
    "Lorena Valencia"
   ],
   "backup": "",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "",
   "observaciones": "",
   "riesgos": "1. inconsistencias contables y tributarias 2. Reprocesos operativos de nómina 3. Inconformidad y reclamaciones de los empleados",
   "obligacion": "Si",
   "factores": "Omisión del analista / tiempo insuficiente para la entrega / Ausencia del responsable sin respaldo capacitado / Fallas en el aplicativo de transferencia WinSCP / No tener acceso al WinSCP"
  },
  {
   "id": "A011",
   "ramo": "Salud",
   "proceso": "Informes",
   "actividad": "Informe incapacidades 180 días",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 1,
    "hasta": 8
   },
   "fechaPorConfirmar": false,
   "comentarioFecha": "Respuesta del 9 dic: «Informe incapacidades 180 días - mensual entre 1-8» → del 1 al 8",
   "insumo": "Relación en excel de empleados con incapacidad mayor a 180 días enviada por nómina",
   "entregable": "Correo con archivo en excel en el que se diligencia el valor quincenal de la póliza de salud del empleado",
   "responsables": [
    "Manuela Zuluaga",
    "Lorena Valencia"
   ],
   "backup": "",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "",
   "observaciones": "",
   "riesgos": "1. No pago de póliza de salud a empleados con incapacidades mayores a 180 días.",
   "obligacion": "Si",
   "factores": "Omisión del analista / Ausencia del responsable sin respaldo capacitado"
  },
  {
   "id": "A012",
   "ramo": "Salud",
   "proceso": "Informes",
   "actividad": "Conciliación de vigentes",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 1,
    "hasta": 20
   },
   "fechaPorConfirmar": false,
   "comentarioFecha": "Respuesta del 9 dic: «Conciliación de vigentes mensual 1-20» → del 1 al 20",
   "insumo": "Informe de vigentes aseguradoras y base de control de salud",
   "entregable": "Correo con los hallazgos a las aseguradoras",
   "responsables": [
    "Manuela Zuluaga",
    "Lorena Valencia"
   ],
   "backup": "",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "Sura",
   "observaciones": "",
   "riesgos": "1. Empleados sin cobertura de póliza de salud / Empleados o beneficiarios sin acceso a servicios médicos 2. Negaciones en prestación de servicios de salud 3. Negación de autorizaciones médicas 4. Errores en la información de los grupos familiares asegurados 5. Tutelas o reclamaciones relacionadas con la prestación del servicio",
   "obligacion": "SI",
   "factores": "Omisión del analista / tiempo insuficiente para la entrega / Ausencia del responsable sin respaldo capacitado"
  },
  {
   "id": "A013",
   "ramo": "Salud",
   "proceso": "Informes",
   "actividad": "Conciliación de beneficio",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 5,
    "hasta": 20
   },
   "fechaPorConfirmar": false,
   "comentarioFecha": "Del 5 al 20: «mensual 5-20», respuesta de Salud del 9 dic",
   "insumo": "Base de control salud",
   "entregable": "Informe con hallazgos de conciliación",
   "responsables": [
    "Manuela Zuluaga",
    "Lorena Valencia"
   ],
   "backup": "",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "",
   "observaciones": "",
   "riesgos": "1. No aplicación del beneficio que da el banco a sus empleados. 2. Cobro errado de la póliza. 3. PQRS asociadas al cobro errado de las pólizas. 5. Aplicación errada del beneficio",
   "obligacion": "En la OS está establecido: \"Aplicar las políticas de beneficios y modalidades de pago correspondientes a los productos adquiridos\"",
   "factores": "Omisión del analista / tiempo insuficiente para la entrega / Ausencia del responsable sin respaldo capacitado"
  },
  {
   "id": "A014",
   "ramo": "Hogar voluntario",
   "proceso": "Informes",
   "actividad": "Informe de vigentes",
   "periodicidad": "Informe de vigentes primera semana mes 1- 6",
   "regla": {
    "tipo": "mensual",
    "desde": 1,
    "hasta": 6
   },
   "fechaPorConfirmar": false,
   "comentarioFecha": "Respuesta del 9 dic: «Mensual: 01 - 06» → del 1 al 6",
   "insumo": "Informe de empleados asegurados vigentes y cancelados al cierre del mes.",
   "entregable": "Informe vigentes y cancelados del mes para Banco",
   "responsables": [
    "Daniela Manco"
   ],
   "backup": "",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "Sura y Allianz",
   "observaciones": "Un informe por cada compañía",
   "riesgos": "1. Incumplimiento de entrega de cifras al cliente",
   "obligacion": "No está establecido por OS",
   "factores": "Omisión del analista / tiempo insuficiente para la entrega / Ausencia del responsable sin respaldo capacitado"
  },
  {
   "id": "A015",
   "ramo": "Hogar voluntario",
   "proceso": "Informes",
   "actividad": "Reporte de beneficio hogar",
   "periodicidad": "Reporte de beneficio hogar primera semana mes 1- 4",
   "regla": {
    "tipo": "mensual",
    "desde": 1,
    "hasta": 4
   },
   "fechaPorConfirmar": false,
   "comentarioFecha": "Respuesta del 9 dic: «Mensual: 01 -04» → del 1 al 4",
   "insumo": "Base de control de hogar",
   "entregable": "Archivo plano txt Reporte concepto 9144",
   "responsables": [
    "Daniela Manco"
   ],
   "backup": "",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "",
   "observaciones": "",
   "riesgos": "1. inconsistencias contables y tributarias 2. Reprocesos operativos de nómina 3. Inconformidad y reclamaciones de los empleados",
   "obligacion": "En la OS está establecido: \"Aplicar las políticas de beneficios y modalidades de pago correspondientes a los productos adquiridos\"",
   "factores": "Omisión del analista / tiempo insuficiente para la entrega / Ausencia del responsable sin respaldo capacitado / Fallas en el aplicativo de transferencia WinSCP / No tener acceso al WinSCP"
  },
  {
   "id": "A016",
   "ramo": "Hogar voluntario",
   "proceso": "Facturación",
   "actividad": "Entrega de facturacion al Analista de facturacion",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 1,
    "hasta": 11
   },
   "fechaPorConfirmar": false,
   "comentarioFecha": "Respuesta del 9 dic: «Mensual: 01 - 11» → del 1 al 11",
   "insumo": "Facturacion recibida aseguradora y verificada",
   "entregable": "Archivo Excel con la estructura de precobro. Facturas y notas crédito en formato PDF. Archivos XML correspondientes.",
   "responsables": [
    "Daniela Manco"
   ],
   "backup": "",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "Sura y Allianz",
   "observaciones": "Se realiza un precobro por cada compañía",
   "riesgos": "1. Mora con los pagos a las asguradoras. 2. PQRS por demoras en el envío de las cuentas de cobro a los empleados 3. Cartera de exfuncionarios",
   "obligacion": "Si, por OS punto 2.1",
   "factores": "Novedades con el sistema de facturación de la aseguradora / Información que llega tarde por parte de la aseguradora / tiempo insuficiente para la entrega"
  },
  {
   "id": "A017",
   "ramo": "Hogar voluntario",
   "proceso": "Facturación",
   "actividad": "Facturación filiales externas",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 1,
    "hasta": 15
   },
   "fechaPorConfirmar": false,
   "comentarioFecha": "Respuesta del 9 dic: «Mensual: 01 -15» → del 1 al 15",
   "insumo": "Relacion de Facturas y Notas crédito y XML y base de control de de hogar",
   "entregable": "Correo electrónico con Facturas, Notas crédito y XML",
   "responsables": [
    "Daniela Manco"
   ],
   "backup": "",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "Sura y Allianz",
   "observaciones": "",
   "riesgos": "1. Mora con los pagos a las asguradoras. 2. PQRS por demoras en el envío de las cuentas de cobro a los empleados 3. Cartera de exfuncionarios",
   "obligacion": "Si",
   "factores": "Novedades con el sistema de facturación de la aseguradora / Información que llega tarde por parte de la aseguradora / tiempo insuficiente para la entrega"
  },
  {
   "id": "A018",
   "ramo": "Hogar voluntario",
   "proceso": "Informes",
   "actividad": "Conciliación de vigentes",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 15,
    "hasta": 30
   },
   "fechaPorConfirmar": false,
   "comentarioFecha": "Respuesta del 9 dic: «Mensual: 15 - 30» → del 15 al 30",
   "insumo": "Informe de vigentes aseguradoras y base de control hogar",
   "entregable": "Correo con los hallazgos a las aseguradoras",
   "responsables": [
    "Daniela Manco"
   ],
   "backup": "",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "Sura y Allianz",
   "observaciones": "Se hace una conciliación por cada aseguradora",
   "riesgos": "1. Inmuebles sin cobertura ante eventos de alto impacto 2. Rechazo de indemnizaciones 3. Errores en la información de la póliza 4. Rechazos en la prestación de asistencias",
   "obligacion": "Si",
   "factores": "Omisión del analista / tiempo insuficiente para la entrega / Ausencia del responsable sin respaldo capacitado"
  },
  {
   "id": "A019",
   "ramo": "Hogar voluntario",
   "proceso": "Informes",
   "actividad": "Conciliación de beneficio",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 15,
    "hasta": 30
   },
   "fechaPorConfirmar": false,
   "comentarioFecha": "Respuesta del 9 dic: «Mensual: 15 - 30» → del 15 al 30",
   "insumo": "Base de control hogar",
   "entregable": "Informe con hallazgos de conciliación",
   "responsables": [
    "Daniela Manco"
   ],
   "backup": "",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "",
   "observaciones": "",
   "riesgos": "1. No aplicación del beneficio que da el banco a sus empleados. 2. Cobro errado de la póliza. 3. PQRS asociadas al cobro errado de las pólizas. 4. Aplicación de doble beneficio",
   "obligacion": "En la OS está establecido: \"Aplicar las políticas de beneficios y modalidades de pago correspondientes a los productos adquiridos\"",
   "factores": "Omisión del analista / tiempo insuficiente para la entrega / Ausencia del responsable sin respaldo capacitado"
  },
  {
   "id": "A020",
   "ramo": "Vida voluntaria",
   "proceso": "Informes",
   "actividad": "Informe de vigentes",
   "periodicidad": "Informe de vigentes primera semana mes 1- 6",
   "regla": {
    "tipo": "mensual",
    "desde": 1,
    "hasta": 6
   },
   "fechaPorConfirmar": false,
   "comentarioFecha": "Respuesta del 9 dic: «Mensual: 01 - 06» → del 1 al 6",
   "insumo": "Informe de empleados asegurados vigentes y cancelados al cierre del mes.",
   "entregable": "Informe vigentes y cancelados del mes para Banco",
   "responsables": [
    "Daniela Manco"
   ],
   "backup": "",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "Sura",
   "observaciones": "",
   "riesgos": "1. Incumplimiento de entrega de cifras al cliente",
   "obligacion": "No está establecido por OS",
   "factores": "Omisión del analista / tiempo insuficiente para la entrega / Ausencia del responsable sin respaldo capacitado"
  },
  {
   "id": "A021",
   "ramo": "Vida voluntaria",
   "proceso": "Informes",
   "actividad": "Reporte de novedades manuales",
   "periodicidad": "Reporte de novedades manuales primera semana mes 1- 4",
   "regla": {
    "tipo": "quincenal",
    "cortes": [
     [
      1,
      15
     ],
     [
      16,
      30
     ]
    ]
   },
   "fechaPorConfirmar": false,
   "comentarioFecha": "El 15 y el 30: «01-04 / 05-15» aclarado el 11 dic: las quincenales se entregan el 15 y el 30",
   "insumo": "Base de control de Vida Vol",
   "entregable": "Archivo plano txt Reporte concepto 2012",
   "responsables": [
    "Daniela Manco"
   ],
   "backup": "",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "",
   "observaciones": "Se entregan dos archivos, uno para ocasionales y otro para fijas",
   "riesgos": "2. Reprocesos operativos de nómina 3. Inconformidad y reclamaciones de los empleados",
   "obligacion": "Si",
   "factores": "Omisión del analista / tiempo insuficiente para la entrega / Ausencia del responsable sin respaldo capacitado / Fallas en el aplicativo de transferencia WinSCP / No tener acceso al WinSCP"
  },
  {
   "id": "A022",
   "ramo": "Vida voluntaria",
   "proceso": "Informes",
   "actividad": "Reporte de novedades Vida Vol",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 1,
    "hasta": 5
   },
   "fechaPorConfirmar": false,
   "comentarioFecha": "Respuesta del 9 dic: «Mensual: 01 - 05» → del 1 al 5",
   "insumo": "Novedades recibidas ya gestionadas y base de control de vida",
   "entregable": "Correo en el cual se notifica envío de novedades a través de la ruta segura",
   "responsables": [
    "Daniela Manco"
   ],
   "backup": "",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "Sura",
   "observaciones": "",
   "riesgos": "1. Asegurados sin cobertura de la póliza de vida / Rechazo de reclamaciones por fallecimiento o incapacidad 2. Objeciones en la atención de siniestros.",
   "obligacion": "Si",
   "factores": "Omisión del analista / tiempo insuficiente para la entrega / Ausencia del responsable sin respaldo capacitado"
  },
  {
   "id": "A023",
   "ramo": "Vida voluntaria",
   "proceso": "Facturación",
   "actividad": "Entrega de facturacion al Analista de facturacion",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 1,
    "hasta": 11
   },
   "fechaPorConfirmar": false,
   "comentarioFecha": "Respuesta del 9 dic: «Mensual: 01 - 11» → del 1 al 11",
   "insumo": "Facturacion recibida aseguradora y verificada",
   "entregable": "Correo con la relación de Facturas y notas crédito en formato PDF. Archivos XML correspondientes por filial",
   "responsables": [
    "Daniela Manco"
   ],
   "backup": "",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "Sura",
   "observaciones": "No hay detalle por asegurado, ya que es descuento de nómina",
   "riesgos": "1. Mora con los pagos a las asguradoras.",
   "obligacion": "Si, por OS punto 2.1",
   "factores": "Novedades con el sistema de facturación de la aseguradora / Información que llega tarde por parte de la aseguradora / tiempo insuficiente para la entrega"
  },
  {
   "id": "A024",
   "ramo": "Vida voluntaria",
   "proceso": "Facturación",
   "actividad": "Facturación filiales externas",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 1,
    "hasta": 9
   },
   "fechaPorConfirmar": false,
   "comentarioFecha": "Respuesta del 9 dic: «Mensual: 01 - 09» → del 1 al 9",
   "insumo": "Relacion de Facturas y Notas crédito y XML y base de control de vida",
   "entregable": "Correo electrónico con Facturas, Notas crédito, XML y relación de empleados",
   "responsables": [
    "Daniela Manco"
   ],
   "backup": "",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "Sura",
   "observaciones": "",
   "riesgos": "1. Mora con los pagos a las asguradoras. 2. PQRS por demoras en el envío de las cuentas de cobro a los empleados 3. Cartera de exfuncionarios",
   "obligacion": "Si",
   "factores": "Novedades con el sistema de facturación de la aseguradora / Información que llega tarde por parte de la aseguradora / tiempo insuficiente para la entrega"
  },
  {
   "id": "A025",
   "ramo": "Vida voluntaria",
   "proceso": "Informes",
   "actividad": "Conciliación de vigentes",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 15,
    "hasta": 30
   },
   "fechaPorConfirmar": false,
   "comentarioFecha": "Respuesta del 9 dic: «Mensual: 15 - 30» → del 15 al 30",
   "insumo": "Informe de vigentes aseguradoras y base de control de Vida Vol",
   "entregable": "Correo con los hallazgos a las aseguradoras",
   "responsables": [
    "Daniela Manco"
   ],
   "backup": "",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "Sura",
   "observaciones": "",
   "riesgos": "1. Asegurados sin cobertura de la póliza de vida 2. Objeciones en la atención de siniestros 3. Errores en la información de los grupos familiares y valores asegurados 4. Diferencias en valores asegurados",
   "obligacion": "Si",
   "factores": "Omisión del analista / tiempo insuficiente para la entrega / Ausencia del responsable sin respaldo capacitado"
  },
  {
   "id": "A026",
   "ramo": "Auxilios de salud",
   "proceso": "Informes",
   "actividad": "Gestionar base de auxilios",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 1,
    "hasta": 3
   },
   "fechaPorConfirmar": false,
   "comentarioFecha": "Respuesta del 9 dic: «Mensual: 01 - 03» → del 1 al 3",
   "insumo": "Correo con la relación de empleados que están solicitando auxilio de salud",
   "entregable": "Base de auxilios actualizada con las novedades recibidas",
   "responsables": [
    "Daniela Manco"
   ],
   "backup": "",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "",
   "observaciones": "",
   "riesgos": "1. Novedades de auxilios sin gestionar 2. No pago de auxilio a empleados",
   "obligacion": "En la OS está establecido: \"Aplicar las políticas de beneficios y modalidades de pago correspondientes a los productos adquiridos\"",
   "factores": "Omisión del analista / tiempo insuficiente para la entrega / Ausencia del responsable sin respaldo capacitado"
  },
  {
   "id": "A027",
   "ramo": "Auxilios de salud",
   "proceso": "Informes",
   "actividad": "Reporte de Pago auxilios nomina",
   "periodicidad": "Quincenal",
   "regla": {
    "tipo": "quincenal",
    "cortes": [
     [
      1,
      15
     ],
     [
      16,
      30
     ]
    ]
   },
   "fechaPorConfirmar": false,
   "comentarioFecha": "El 15 y el 30: «01-04 / 05-15» aclarado el 11 dic: las quincenales se entregan el 15 y el 30",
   "insumo": "Base de auxilios actualizada con las novedades recibidas",
   "entregable": "Archivo plano TXT con la relación de auxilios concepto 1019",
   "responsables": [
    "Daniela Manco"
   ],
   "backup": "",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "",
   "observaciones": "Se entregan dos archivos, uno para ocasionales y otro para fijas",
   "riesgos": "1. No pago de auxilio a empleados 2. Reprocesos operativos de nómina 3. Inconformidad y relcamaciones de los empleados 4. Inconsistencias contables y tributarias",
   "obligacion": "En la OS está establecido: \"Aplicar las políticas de beneficios y modalidades de pago correspondientes a los productos adquiridos\"",
   "factores": "Omisión del analista / tiempo insuficiente para la entrega / Ausencia del responsable sin respaldo capacitado"
  },
  {
   "id": "A028",
   "ramo": "Auxilios de salud",
   "proceso": "Informes",
   "actividad": "Reporte de auxilio filiales externas",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 1,
    "hasta": 5
   },
   "fechaPorConfirmar": false,
   "comentarioFecha": "Respuesta del 9 dic: «Mensual: 01 - 05» → del 1 al 5",
   "insumo": "Base de auxilios actualizada con las novedades recibidas",
   "entregable": "Correo con la relación de auxilios por cada empleado",
   "responsables": [
    "Daniela Manco"
   ],
   "backup": "",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "",
   "observaciones": "Se gestiona para Nequi y Wenia",
   "riesgos": "1. No pago de auxilio a empleados 2. Reprocesos operativos de nómina 3. Inconformidad y relcamaciones de los empleados 4. Inconsistencias contables y tributarias",
   "obligacion": "En la OS está establecido: \"Aplicar las políticas de beneficios y modalidades de pago correspondientes a los productos adquiridos\"",
   "factores": "Omisión del analista / tiempo insuficiente para la entrega / Ausencia del responsable sin respaldo capacitado"
  },
  {
   "id": "A029",
   "ramo": "Auxilios de salud",
   "proceso": "Informes",
   "actividad": "Conciliación de auxilios de salud",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 15,
    "hasta": 30
   },
   "fechaPorConfirmar": false,
   "comentarioFecha": "Respuesta del 9 dic: «Mensual: 15 - 30» → del 15 al 30",
   "insumo": "Reporte de nómina con detalle de auxilios",
   "entregable": "Hallazgos de la conciliación",
   "responsables": [
    "Daniela Manco"
   ],
   "backup": "",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "",
   "observaciones": "Se gestiona para Nequi y Wenia",
   "riesgos": "1. Pagos errados de auxilios 2. pagos de auxilios que no corresponden 3. No pago de auxilios que si aplcian",
   "obligacion": "En la OS está establecido: \"Aplicar las políticas de beneficios y modalidades de pago correspondientes a los productos adquiridos\"",
   "factores": "Omisión del analista / tiempo insuficiente para la entrega / Ausencia del responsable sin respaldo capacitado"
  },
  {
   "id": "A030",
   "ramo": "Patronales",
   "proceso": "Informes",
   "actividad": "Conciliación de patronales",
   "periodicidad": "Anual",
   "regla": {
    "tipo": "anual",
    "mes": 3
   },
   "fechaPorConfirmar": false,
   "comentarioFecha": "Respuesta del 9 dic: «Anual: Abril» → todo Abril: vence el último día hábil del mes",
   "insumo": "Base con la relación de empleados y primas de patronales",
   "entregable": "Hallazgos de conciliación",
   "responsables": [
    "Daniela Manco"
   ],
   "backup": "",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "",
   "observaciones": "Se concilia contra primas de vigencia anterior",
   "riesgos": "1. No identificación oportuna de inconsistencias",
   "obligacion": "Si",
   "factores": "1. No contar con la información de renovaciones pasadas 2. Omisión del analista 3. Ausencia del responsable sin respaldo capacitado"
  },
  {
   "id": "A031",
   "ramo": "Patronales",
   "proceso": "Facturación",
   "actividad": "Entrega de facturacion al Analista de facturacion",
   "periodicidad": "Anual",
   "regla": {
    "tipo": "anual",
    "mes": 3
   },
   "fechaPorConfirmar": false,
   "comentarioFecha": "Respuesta del 9 dic: «Anual: Abril» → todo Abril: vence el último día hábil del mes",
   "insumo": "Facturacion recibida aseguradora y verificada",
   "entregable": "Correo con relación de Facturas y notas crédito en formato PDF. Archivos XML correspondientes por filial",
   "responsables": [
    "Daniela Manco"
   ],
   "backup": "",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "",
   "observaciones": "Se concilia contra primas de vigencia anterior",
   "riesgos": "1. Mora con los pagos a la aseguradora",
   "obligacion": "Si",
   "factores": "Novedades con el sistema de facturación de la aseguradora / Información que llega tarde por parte de la aseguradora / tiempo insuficiente para la entrega"
  },
  {
   "id": "A032",
   "ramo": "Patronales",
   "proceso": "Informes",
   "actividad": "Aporte de beneficio concepto 9156",
   "periodicidad": "Anual",
   "regla": {
    "tipo": "anual",
    "mes": 3
   },
   "fechaPorConfirmar": false,
   "comentarioFecha": "Respuesta del 9 dic: «Anual: Abril» → todo Abril: vence el último día hábil del mes",
   "insumo": "Base con la relación de empleados y primas de patronales",
   "entregable": "Archivo plano TXT con la relación del beneficio concepto 9156",
   "responsables": [
    "Daniela Manco"
   ],
   "backup": "",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "",
   "observaciones": "Se concilia contra primas de vigencia anterior",
   "riesgos": "1. inconsistencias contables y tributarias 2. Reprocesos operativos de nómina",
   "obligacion": "En la OS está establecido: \"Aplicar las políticas de beneficios y modalidades de pago correspondientes a los productos adquiridos\"",
   "factores": "Omisión del analista / tiempo insuficiente para la entrega / Ausencia del responsable sin respaldo capacitado / Fallas en el aplicativo de transferencia WinSCP / No tener acceso al WinSCP"
  }
 ]
});
