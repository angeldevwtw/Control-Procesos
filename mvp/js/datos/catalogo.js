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
  "Operativa": "Juliana Zapata",
  "Servicio al Cliente": "Clara Inés Escobar"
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
  },
  {
   "id": "A101",
   "ramo": "Autos",
   "proceso": "Facturación",
   "actividad": "Solicitar envío de facturación a la aseguradora (Movimientos del mes)",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 1,
    "hasta": 31
   },
   "fechaPorConfirmar": true,
   "comentarioFecha": "Del Excel: «Mensual» → del día 1 al 31. Falta que la líder la confirme.",
   "insumo": "Correo con solicitud de entrega facturas",
   "entregable": "Relacion de Facturas y Notas crédito y XML",
   "responsables": [
    "Isabel Vidales"
   ],
   "backup": "Juliana Zapata",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "Sura",
   "observaciones": "",
   "riesgos": "No recibir oportunamente el detalle de la facturación y que no se alcance a procesar dentro del cronograma establecido por el banco.",
   "obligacion": "Si",
   "factores": "Omisión del analista /Ausencia del responsable sin respaldo capacitado"
  },
  {
   "id": "A102",
   "ramo": "Autos",
   "proceso": "Facturación",
   "actividad": "Recepcion facturas y XML y relacion de cobro (Movimientos del mes)",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 1,
    "hasta": 31
   },
   "fechaPorConfirmar": true,
   "comentarioFecha": "Del Excel: «Mensual» → del día 1 al 31. Falta que la líder la confirme.",
   "insumo": "Relacion de Facturas y Notas crédito y XML",
   "entregable": "Revision detallada de la facturación",
   "responsables": [
    "Isabel Vidales"
   ],
   "backup": "Juliana Zapata",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "Mapfre/Allianz",
   "observaciones": "",
   "riesgos": "1. No recibir oportunamente el detalle de la facturación y que no se alcance a procesar dentro del crono grama establecido por el banco. 2. Si no hay revisión se puede generar un cobro errado al empleado",
   "obligacion": "Si",
   "factores": "Omisión de la aseguradora, novedades con el sistema de faturación de la aseguradora, novedadesde envío o recepción del correo electrónico"
  },
  {
   "id": "A103",
   "ramo": "Autos",
   "proceso": "Facturación",
   "actividad": "Revision de relacion de facturacion aplicables por empleado",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 1,
    "hasta": 31
   },
   "fechaPorConfirmar": true,
   "comentarioFecha": "Del Excel: «Mensual» → del día 1 al 31. Falta que la líder la confirme.",
   "insumo": "Base de control datos empleado, vehículo, valores asegurados, primas",
   "entregable": "Confirmación informacion facturacion empleado correcta (No se envía notificación, se trata de una verificación interna)",
   "responsables": [
    "Isabel Vidales"
   ],
   "backup": "Juliana Zapata",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "",
   "observaciones": "",
   "riesgos": "1. Cobro errado de póliza 2. Omisión de cobros 3. Pérdida de ingresos del banco por facturación incompleta a los empleados 4. Quejas de los empleados asociadas a los cobros de sus pólizas de autos",
   "obligacion": "Si",
   "factores": "Omisión del analista / Ausencia del responsable sin respaldo capacitado"
  },
  {
   "id": "A104",
   "ramo": "Autos",
   "proceso": "Facturación",
   "actividad": "Revision facturacion por filial",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 1,
    "hasta": 31
   },
   "fechaPorConfirmar": true,
   "comentarioFecha": "Del Excel: «Mensual» → del día 1 al 31. Falta que la líder la confirme.",
   "insumo": "Base planta empleados",
   "entregable": "Confirmacion que el empleado pertenece a la filial facturada",
   "responsables": [
    "Isabel Vidales"
   ],
   "backup": "Juliana Zapata",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "",
   "observaciones": "",
   "riesgos": "1. Cobro en filial errada 2. desconciliación contable",
   "obligacion": "Si",
   "factores": "Omisión del analista / no contar con planta de empleados o tener una desactualizada"
  },
  {
   "id": "A105",
   "ramo": "Autos",
   "proceso": "Informes",
   "actividad": "Reporte Facturación de filiales Externas (Envío de facturas y relación de los empleados a los que corresponden las facturas)",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 1,
    "hasta": 31
   },
   "fechaPorConfirmar": true,
   "comentarioFecha": "Del Excel: «Mensual» → del día 1 al 31. Falta que la líder la confirme.",
   "insumo": "",
   "entregable": "",
   "responsables": [
    "Isabel Vidales"
   ],
   "backup": "Juliana Zapata",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "",
   "observaciones": "",
   "riesgos": "",
   "obligacion": "",
   "factores": ""
  },
  {
   "id": "A106",
   "ramo": "Autos",
   "proceso": "Informes",
   "actividad": "Informe de beneficio Nequi para analista de facturación (Detalle del % que asume cada parte, banco y empleado)",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 1,
    "hasta": 31
   },
   "fechaPorConfirmar": true,
   "comentarioFecha": "Del Excel: «Mensual» → del día 1 al 31. Falta que la líder la confirme.",
   "insumo": "Relación en excel del beneficio que otorga Nequi a cada empleado",
   "entregable": "Correo con excel adjunto en el que se anexa el número de la póliza",
   "responsables": [
    "Isabel Vidales"
   ],
   "backup": "Juliana Zapata",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "",
   "observaciones": "",
   "riesgos": "No, es control interno",
   "obligacion": "Omisión del analista / desconocimiento del proceso por parte del analista",
   "factores": "No, es control interno"
  },
  {
   "id": "A107",
   "ramo": "Salud",
   "proceso": "Facturación",
   "actividad": "Solicitar envio de facturación (Movimientos del mes)",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 1,
    "hasta": 31
   },
   "fechaPorConfirmar": true,
   "comentarioFecha": "Del Excel: «Mensual» → del día 1 al 31. Falta que la líder la confirme.",
   "insumo": "Correo con solicitud de entrega facturas, base de cartera de Sura",
   "entregable": "Relacion de Facturas y Notas crédito y XML",
   "responsables": [
    "Manuela Zuluaga",
    "Lorena Valencia"
   ],
   "backup": "",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "Sura",
   "observaciones": "",
   "riesgos": "No recibir oportunamente el detalle de la facturación y que no se alcance a procesar dentro del cronograma establecido por el banco",
   "obligacion": "Si",
   "factores": "Omisión del analista / Ausencia del responsable sin respaldo capacitado"
  },
  {
   "id": "A108",
   "ramo": "Salud",
   "proceso": "Facturación",
   "actividad": "Revision de relacion de facturacion aplicables por empleado",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 1,
    "hasta": 31
   },
   "fechaPorConfirmar": true,
   "comentarioFecha": "Del Excel: «Mensual» → del día 1 al 31. Falta que la líder la confirme.",
   "insumo": "Base de control de salud y vigentes de aseguradora",
   "entregable": "Confirmación informacion facturacion empleado correcta",
   "responsables": [
    "Manuela Zuluaga",
    "Lorena Valencia"
   ],
   "backup": "",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "",
   "observaciones": "",
   "riesgos": "1. Cobro errado de póliza 2. No identificar oportunamente inconsistencias en las primas 3. Cobro de asegurados retirados 4. Omisión de cobro a asegurados vigentes",
   "obligacion": "Si",
   "factores": "Omisión del analista / Ausencia del responsable sin respaldo capacitado"
  },
  {
   "id": "A109",
   "ramo": "Salud",
   "proceso": "Informes",
   "actividad": "Informe de beneficio Nequi para analista de facturación (Detalle del % que asume cada parte, banco y empleado)",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 1,
    "hasta": 31
   },
   "fechaPorConfirmar": true,
   "comentarioFecha": "Del Excel: «Mensual» → del día 1 al 31. Falta que la líder la confirme.",
   "insumo": "Relación en excel del beneficio que otorga Nequi a cada empleado",
   "entregable": "Correo con excel adjunto en el que se anexa el número de la póliza",
   "responsables": [
    "Manuela Zuluaga",
    "Lorena Valencia"
   ],
   "backup": "",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "",
   "observaciones": "",
   "riesgos": "1. Incumplimiento de entrega de cifras al cliente",
   "obligacion": "No, es control interno",
   "factores": "Omisión del analista / desconocimiento del proceso por parte del analista"
  },
  {
   "id": "A110",
   "ramo": "Hogar voluntario",
   "proceso": "Facturación",
   "actividad": "Solicitar envio de facturación",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 1,
    "hasta": 31
   },
   "fechaPorConfirmar": true,
   "comentarioFecha": "Del Excel: «Mensual» → del día 1 al 31. Falta que la líder la confirme.",
   "insumo": "Correo con solicitud de entrega facturas",
   "entregable": "Relacion de Facturas y Notas crédito y XML",
   "responsables": [
    "Daniela Manco"
   ],
   "backup": "",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "Sura",
   "observaciones": "",
   "riesgos": "No recibir oportunamente el detalle de la facturación y que no se alcance a procesar dentro del cronograma establecido por el banco",
   "obligacion": "Si",
   "factores": "Omisión del analista / Ausencia del responsable sin respaldo capacitado"
  },
  {
   "id": "A111",
   "ramo": "Hogar voluntario",
   "proceso": "Facturación",
   "actividad": "Recepcion facturas y XML y relacion de cobro",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 1,
    "hasta": 31
   },
   "fechaPorConfirmar": true,
   "comentarioFecha": "Del Excel: «Mensual» → del día 1 al 31. Falta que la líder la confirme.",
   "insumo": "Correo con las facturas, notas créditos y XML",
   "entregable": "Revision detallada de la facturación",
   "responsables": [
    "Daniela Manco"
   ],
   "backup": "",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "Allianz",
   "observaciones": "",
   "riesgos": "1. No recibir oportunamente el detalle de la facturación y que no se alcance a procesar dentro del crono grama establecido por el banco. 2. Si no hay revisión se puede generar un cobro errado al empleado",
   "obligacion": "Si",
   "factores": "Omisión de la aseguradora, novedades con el sistema de faturación de la aseguradora, novedadesde envío o recepción del correo electrónico"
  },
  {
   "id": "A112",
   "ramo": "Hogar voluntario",
   "proceso": "Facturación",
   "actividad": "Revision de relacion de facturacion aplicables por empleado",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 1,
    "hasta": 31
   },
   "fechaPorConfirmar": true,
   "comentarioFecha": "Del Excel: «Mensual» → del día 1 al 31. Falta que la líder la confirme.",
   "insumo": "Base de control de hogar y vigentes de aseguradora",
   "entregable": "Confirmación informacion facturacion empleado correcta",
   "responsables": [
    "Daniela Manco"
   ],
   "backup": "",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "",
   "observaciones": "",
   "riesgos": "1. Cobro errado de póliza",
   "obligacion": "Si",
   "factores": "Omisión del analista / Ausencia del responsable sin respaldo capacitado"
  },
  {
   "id": "A113",
   "ramo": "Vida voluntaria",
   "proceso": "Facturación",
   "actividad": "Solicitar cierre del mes",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 1,
    "hasta": 4
   },
   "fechaPorConfirmar": true,
   "comentarioFecha": "Del Excel: «Mensual» → del día 1 al 4. Falta que la líder la confirme.",
   "insumo": "Novedades recibidas ya gestionadas",
   "entregable": "Correo con la solicitud del cierre del mes a la aseguradora",
   "responsables": [
    "Daniela Manco"
   ],
   "backup": "",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "Sura",
   "observaciones": "",
   "riesgos": "1. No recibir oportunamente el detalle de la facturación y que no se alcance a procesar dentro del crono grama establecido por el banco.",
   "obligacion": "Si",
   "factores": "Omisión del analista / tiempo insuficiente para la entrega / Ausencia del responsable sin respaldo capacitado"
  },
  {
   "id": "A114",
   "ramo": "Vida voluntaria",
   "proceso": "Facturación",
   "actividad": "Recepcion recibos y relacion de cobro",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 1,
    "hasta": 31
   },
   "fechaPorConfirmar": true,
   "comentarioFecha": "Del Excel: «Mensual» → del día 1 al 31. Falta que la líder la confirme.",
   "insumo": "Detalle en excel de cobro, relación de recibos y base de vigentes por filial",
   "entregable": "Revision detallada de la facturación",
   "responsables": [
    "Daniela Manco"
   ],
   "backup": "",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "Sura",
   "observaciones": "",
   "riesgos": "1. No recibir oportunamente el detalle de la facturación y que no se alcance a procesar dentro del crono grama establecido por el banco. 2. Si no hay revisión se puede generar un cobro errado al empleado",
   "obligacion": "Si",
   "factores": "Omisión de la aseguradora, novedades con el sistema de faturación de la aseguradora, novedadesde envío o recepción del correo electrónico"
  },
  {
   "id": "A115",
   "ramo": "Vida voluntaria",
   "proceso": "Facturación",
   "actividad": "Solicitud de facturas en PDF y XML a aseguradora",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 1,
    "hasta": 31
   },
   "fechaPorConfirmar": true,
   "comentarioFecha": "Del Excel: «Mensual» → del día 1 al 31. Falta que la líder la confirme.",
   "insumo": "Revision detallada de la facturación",
   "entregable": "Correo solicitando los PDF de las facturas y sus XML correspondientes",
   "responsables": [
    "Daniela Manco"
   ],
   "backup": "",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "",
   "observaciones": "",
   "riesgos": "1. No recibir oportunamente el detalle de la facturación y que no se alcance a procesar dentro del crono grama establecido por el banco.",
   "obligacion": "Si",
   "factores": "Omisión de la aseguradora, novedades con el sistema de faturación de la aseguradora, novedadesde envío o recepción del correo electrónico"
  },
  {
   "id": "A116",
   "ramo": "Vida voluntaria",
   "proceso": "Facturación",
   "actividad": "Revision de relacion de facturacion aplicables por filial (Pre-conciliación)",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 1,
    "hasta": 31
   },
   "fechaPorConfirmar": true,
   "comentarioFecha": "Del Excel: «Mensual» → del día 1 al 31. Falta que la líder la confirme.",
   "insumo": "Base de control de Vida Vol y vigentes de aseguradora",
   "entregable": "Confirmación informacion facturacion por filial correcta",
   "responsables": [
    "Daniela Manco"
   ],
   "backup": "",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "",
   "observaciones": "",
   "riesgos": "1. No recibir oportunamente el detalle de la facturación y que no se alcance a procesar dentro del crono grama establecido por el banco. 2. Si no hay revisión se puede generar un cobro errado a ls filial",
   "obligacion": "Si",
   "factores": "Omisión de la aseguradora, novedades con el sistema de faturación de la aseguradora, novedadesde envío o recepción del correo electrónico"
  },
  {
   "id": "A117",
   "ramo": "Bicicletas",
   "proceso": "Facturación",
   "actividad": "Solicitar envio de facturación",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 1,
    "hasta": 3,
    "habil": true
   },
   "fechaPorConfirmar": true,
   "comentarioFecha": "Del Excel: «Mensual /Dentro de los primeros 3 días hábiles del mes» → del día hábil 1 al 3. Falta que la líder la confirme.",
   "insumo": "Correo con solicitud de entrega facturas",
   "entregable": "Relacion de Facturas y Notas crédito y XML",
   "responsables": [
    "Nelson Agudelo"
   ],
   "backup": "Isabel Vidales",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "Sura",
   "observaciones": "",
   "riesgos": "No recibir oportunamente el detalle de la facturación y que no se alcance a procesar dentro del crono grama establecido por el banco",
   "obligacion": "Si",
   "factores": "Omisión del analista /Ausencia del responsable sin respaldo capacitado"
  },
  {
   "id": "A118",
   "ramo": "Bicicletas",
   "proceso": "Facturación",
   "actividad": "Recepcion facturas y XML y relacion de cobro",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 1,
    "hasta": 5,
    "habil": true
   },
   "fechaPorConfirmar": true,
   "comentarioFecha": "Del Excel: «Mensual /Dentro de los primeros 5 días hábiles del mes» → del día hábil 1 al 5. Falta que la líder la confirme.",
   "insumo": "Relacion de Facturas y Notas crédito y XML",
   "entregable": "Revision detallada de la facturación",
   "responsables": [
    "Nelson Agudelo"
   ],
   "backup": "Isabel Vidales",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "Sura",
   "observaciones": "",
   "riesgos": "1. No recibir oportunamente el detalle de la facturación y que no se alcance a procesar dentro del crono grama establecido por el banco. 2. Si no hay revisión se puede generar un cobro errado al empleado",
   "obligacion": "Si",
   "factores": "Omisión de la aseguradora, novedades con el sistema de faturación de la aseguradora, novedadesde envío o recepción del correo electrónico"
  },
  {
   "id": "A119",
   "ramo": "Bicicletas",
   "proceso": "Facturación",
   "actividad": "Revision de relacion de facturacion aplicables por empleado",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 8,
    "hasta": 14
   },
   "fechaPorConfirmar": true,
   "comentarioFecha": "Del Excel: «Mensual /Segunda semana del mes» → del día 8 al 14. Falta que la líder la confirme.",
   "insumo": "Base de control datos empleado, bicicleta, valores asegurados, primas",
   "entregable": "Confirmación informacion facturacion empleado correcta",
   "responsables": [
    "Nelson Agudelo"
   ],
   "backup": "Isabel Vidales",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "Sura",
   "observaciones": "",
   "riesgos": "1. Cobro errado de póliza 2. Omisión de cobros 3. Pérdida de ingresos del banco por facturación incompleta a los empleados 4. Quejas de los empelados asociadas a los cobros de sus pólizas de autos",
   "obligacion": "Si",
   "factores": "Omisión del analista / Ausencia del responsable sin respaldo capacitado"
  },
  {
   "id": "A120",
   "ramo": "Bicicletas",
   "proceso": "Facturación",
   "actividad": "Revision facturacion por filial",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 8,
    "hasta": 14
   },
   "fechaPorConfirmar": true,
   "comentarioFecha": "Del Excel: «Mensual / Segunda semana del mes» → del día 8 al 14. Falta que la líder la confirme.",
   "insumo": "Base planta empleados",
   "entregable": "Confirmacion que el empleado pertenece a la filial facturada",
   "responsables": [
    "Nelson Agudelo"
   ],
   "backup": "Isabel Vidales",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "Sura",
   "observaciones": "",
   "riesgos": "1. Cobro en filial errada 2. desconciliación contable",
   "obligacion": "Si",
   "factores": "Omisión del analista / no contar con planta de empleados o tener una desactualizada"
  },
  {
   "id": "A121",
   "ramo": "Bicicletas",
   "proceso": "Facturación",
   "actividad": "Entrega de facturacion al Analista de facturacion",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 1,
    "hasta": 31
   },
   "fechaPorConfirmar": true,
   "comentarioFecha": "Del Excel: «Mensual / De acuerdo con el cronograma del mes» → del día 1 al 31. Falta que la líder la confirme.",
   "insumo": "Facturacion recibida aseguradora y verificada",
   "entregable": "Archivo Excel con la estructura de precobro. Facturas y notas crédito en formato PDF. Archivos XML correspondientes,",
   "responsables": [
    "Nelson Agudelo"
   ],
   "backup": "Isabel Vidales",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "Sura",
   "observaciones": "La entrega debe realizarse antes de la entrega de facturacion al Banco según cronograma",
   "riesgos": "1. Mora con los pagos a las asguradoras. 2. PQRS por demoras en el envío de las cuentas de cobro a los empleados 3. Cartera de exfuncionarios",
   "obligacion": "Si, por OS punto 2.1",
   "factores": "Novedades con el sistema de facturación de la aseguradora / Información que llega tarde por parte de la aseguradora / tiempo insuficiente para la entrega"
  },
  {
   "id": "A122",
   "ramo": "Bicicletas",
   "proceso": "Informes",
   "actividad": "Conciliación de vigentes",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 22,
    "hasta": 31
   },
   "fechaPorConfirmar": true,
   "comentarioFecha": "Del Excel: «Mensual /Última semana del mes» → del día 22 al 31. Falta que la líder la confirme.",
   "insumo": "Informe de vigentes aseguradora y base de control de bicicletas",
   "entregable": "Correo con los hallazgos a la aseguradora",
   "responsables": [
    "Nelson Agudelo"
   ],
   "backup": "Isabel Vidales",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "Sura",
   "observaciones": "",
   "riesgos": "1. Bicicletas sin cobertura / Demandas o reclamaciones por ausencia de cobertura no identificada oportunamente 2. Negociones en prestación de servicios y atención de siniestros 3. Errores en la información de la póliza 4. Pérdidas económicas para empleados y para el banco 5. Afectación reputacional frente a Bancolombia",
   "obligacion": "Si",
   "factores": "Omisión del analista / tiempo insuficiente para la entrega / Ausencia del responsable sin respaldo capacitado / No disponibilidad de bases actualizadas de las aseguradoras / Ausencia del responsable sin respaldo capacitado / Errores en la información suministrada por las aseguradoras"
  },
  {
   "id": "A123",
   "ramo": "Vida y hogar deudor",
   "proceso": "Facturación",
   "actividad": "Reporte de novedades",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 1,
    "hasta": 3,
    "habil": true
   },
   "fechaPorConfirmar": true,
   "comentarioFecha": "Del Excel: «Mensual /Dentro de los primeros 3 días hábiles del mes» → del día hábil 1 al 3. Falta que la líder la confirme.",
   "insumo": "Novedades de inclusión, modificación y retiro recibidas durante el mes",
   "entregable": "1. Allianz cargue de novedades mes vencido en Portal de Vida 2. Axa radicación de novedades mes vencido en ruta segura",
   "responsables": [
    "Nelson Agudelo"
   ],
   "backup": "Manuela Zuluaga",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "AXA y Allianz",
   "observaciones": "Un informe por cada compañía",
   "riesgos": "1. No recibir oportunamente el detalle de la facturación y que no se alcance a procesar dentro del crono grama establecido por el banco.",
   "obligacion": "Si",
   "factores": "Omisión del analista / tiempo insuficiente para la entrega / Ausencia del responsable sin respaldo capacitado"
  },
  {
   "id": "A124",
   "ramo": "Vida y hogar deudor",
   "proceso": "Facturación",
   "actividad": "Recepcion facturas y XML y relacion de cobro",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 8,
    "hasta": 14
   },
   "fechaPorConfirmar": true,
   "comentarioFecha": "Del Excel: «Mensual /Segunda semana del mes» → del día 8 al 14. Falta que la líder la confirme.",
   "insumo": "Correo con las facturas, notas créditos y XML",
   "entregable": "Revision detallada de la facturación",
   "responsables": [
    "Nelson Agudelo"
   ],
   "backup": "Manuela Zuluaga",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "AXA y Allianz",
   "observaciones": "Se hace revisión por cada compañía",
   "riesgos": "1. No recibir oportunamente el detalle de la facturación y que no se alcance a procesar dentro del crono grama establecido por el banco. 2. Si no hay revisión se puede generar un cobro errado al empleado",
   "obligacion": "Si",
   "factores": "Omisión de las aseguradoras, novedades con el sistemas de faturación de las aseguradoras, novedades de envío o recepción del correo electrónico"
  },
  {
   "id": "A125",
   "ramo": "Vida y hogar deudor",
   "proceso": "Facturación",
   "actividad": "Revision de relacion de facturacion aplicables por empleado",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 8,
    "hasta": 14
   },
   "fechaPorConfirmar": true,
   "comentarioFecha": "Del Excel: «Mensual /Segunda semana del mes» → del día 8 al 14. Falta que la líder la confirme.",
   "insumo": "Base de control de deudores y relaciones de cobro de las compañías",
   "entregable": "Confirmación informacion facturacion empleado correcta",
   "responsables": [
    "Nelson Agudelo"
   ],
   "backup": "Manuela Zuluaga",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "AXA y Allianz",
   "observaciones": "Se hace revisión por cada compañía",
   "riesgos": "1. Cobro errado de póliza",
   "obligacion": "Si",
   "factores": "Omisión del analista / Ausencia del responsable sin respaldo capacitado"
  },
  {
   "id": "A126",
   "ramo": "Vida y hogar deudor",
   "proceso": "Facturación",
   "actividad": "Entrega de facturacion al Analista de facturacion",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 1,
    "hasta": 31
   },
   "fechaPorConfirmar": true,
   "comentarioFecha": "Del Excel: «Mensual / De acuerdo con el cronograma del mes» → del día 1 al 31. Falta que la líder la confirme.",
   "insumo": "Facturacion recibida aseguradora y verificada",
   "entregable": "Archivo Excel con la estructura de precobro. Facturas y notas crédito en formato PDF. Archivos XML correspondientes.",
   "responsables": [
    "Nelson Agudelo"
   ],
   "backup": "Manuela Zuluaga",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "AXA y Allianz",
   "observaciones": "Se realiza un precobro por cada compañía",
   "riesgos": "1. Mora con los pagos a las asguradoras. 2. PQRS por demoras en el envío de las cuentas de cobro a los empleados 3. Cartera de exfuncionarios",
   "obligacion": "Si, por OS punto 2.1",
   "factores": "Novedades con el sistema de facturación de la aseguradora / Información que llega tarde por parte de la aseguradora / tiempo insuficiente para la entrega"
  },
  {
   "id": "A127",
   "ramo": "Vida y hogar deudor",
   "proceso": "Informes",
   "actividad": "Conciliación de vigentes",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 22,
    "hasta": 31
   },
   "fechaPorConfirmar": true,
   "comentarioFecha": "Del Excel: «Mensual /Última semana del mes» → del día 22 al 31. Falta que la líder la confirme.",
   "insumo": "Informe de vigentes aseguradoras y base de control de deduores",
   "entregable": "Correo con los hallazgos a las aseguradoras",
   "responsables": [
    "Nelson Agudelo"
   ],
   "backup": "Manuela Zuluaga",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "AXA y Allianz",
   "observaciones": "Se hace una conciliación por cada aseguradora",
   "riesgos": "1. Inmuebles sin cobertura ante eventos de alto impacto 2. Asegurados sin cobertura de la póliza de vida 3. Rechazo de indemnizaciones 4. Errores en la información de la póliza 5. Rechazos en la prestación de asistencias",
   "obligacion": "Si",
   "factores": "Omisión del analista / tiempo insuficiente para la entrega / Ausencia del responsable sin respaldo capacitado"
  },
  {
   "id": "A128",
   "ramo": "Vida y hogar deudor",
   "proceso": "Informes",
   "actividad": "Gestión de endosos Deudores póliza empleados",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 15,
    "hasta": 21
   },
   "fechaPorConfirmar": true,
   "comentarioFecha": "Del Excel: «Mensual /Tercera semana del mes» → del día 15 al 21. Falta que la líder la confirme.",
   "insumo": "Relacion de inclusiones en colectiva con crédito Mixto (Crédito convencionado e Hipotecario para mismo inmueble)",
   "entregable": "Correo con relacion de endosos incluidos y excluidos. Actualizacion de data en grupo Teams ENDOSOS EMPLEADOS Y ALTERNATIVOS 365",
   "responsables": [
    "Nelson Agudelo"
   ],
   "backup": "Manuela Zuluaga",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "AXA",
   "observaciones": "",
   "riesgos": "1. Doble cobro de póliza de hogar. 2. PQRS asociadas al cobro de póliza en la cuota del crédito teniendo un endoso aprobado. 3. Coexistencia de pólizas",
   "obligacion": "Si por anexo operativo",
   "factores": "Omisión del analista / Ausencia del responsable sin respaldo capacitado"
  },
  {
   "id": "A129",
   "ramo": "Vida y hogar deudor",
   "proceso": "Informes",
   "actividad": "Seguimiento a endosos vencidos",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 15,
    "hasta": 21
   },
   "fechaPorConfirmar": true,
   "comentarioFecha": "Del Excel: «Mensual /Tercera semana del mes» → del día 15 al 21. Falta que la líder la confirme.",
   "insumo": "Base de control de deudores",
   "entregable": "Relación de endosos a los cuáles se les debe enviar comunicado solicitando la actualización del endoso",
   "responsables": [
    "Nelson Agudelo"
   ],
   "backup": "Manuela Zuluaga",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "",
   "observaciones": "",
   "riesgos": "1. Inmuebles sin cobertura ante eventos de alto impacto 2. Asegurados sin cobertura de la póliza de vida 3. Rechazo de indemnizaciones",
   "obligacion": "Si por anexo operativo",
   "factores": "Omisión del analista / Ausencia del responsable sin respaldo capacitado"
  },
  {
   "id": "A130",
   "ramo": "Servicio odontológico",
   "proceso": "Facturación",
   "actividad": "Reporte de novedades",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 1,
    "hasta": 1,
    "habil": true
   },
   "fechaPorConfirmar": true,
   "comentarioFecha": "Del Excel: «Mensual / Primer día hábil del mes» → el día hábil 1. Falta que la líder la confirme.",
   "insumo": "Novedades de inclusión, modificación y retiro recibidas durante el mes",
   "entregable": "2. Radicación de archivo de vigentes en ruta segura",
   "responsables": [
    "Yury Vanessa Gonzalez"
   ],
   "backup": "Lina Marcela Valencia",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "Oral Home",
   "observaciones": "Por correo se comparten Migos para que Oral Home genere la facturación",
   "riesgos": "1. No recibir oportunamente el detalle de la facturación y que no se alcance a procesar dentro del crono grama establecido por el banco.",
   "obligacion": "Si",
   "factores": "Omisión del analista / tiempo insuficiente para la entrega / Ausencia del responsable sin respaldo capacitado"
  },
  {
   "id": "A131",
   "ramo": "Servicio odontológico",
   "proceso": "Facturación",
   "actividad": "Recepcion facturas y XML y relacion de cobro",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 1,
    "hasta": 3,
    "habil": true
   },
   "fechaPorConfirmar": true,
   "comentarioFecha": "Del Excel: «Mensual /Dentro de los primeros 3 días hábiles del mes» → del día hábil 1 al 3. Falta que la líder la confirme.",
   "insumo": "Relacion de Facturas y Notas crédito y XML",
   "entregable": "Revision detallada de la facturación",
   "responsables": [
    "Yury Vanessa Gonzalez"
   ],
   "backup": "Lina Marcela Valencia",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "Oral Home",
   "observaciones": "",
   "riesgos": "1. No recibir oportunamente el detalle de la facturación y que no se alcance a procesar dentro del crono grama establecido por el banco. 2. Si no hay revisión se puede generar un cobro errado al empleado",
   "obligacion": "Si",
   "factores": "Omisión del prestador, novedades con el sistema de faturación del aliado, novedadesde envío o recepción del correo electrónico"
  },
  {
   "id": "A132",
   "ramo": "Servicio odontológico",
   "proceso": "Facturación",
   "actividad": "Revision de relacion de facturacion aplicables por empleado",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 1,
    "hasta": 3,
    "habil": true
   },
   "fechaPorConfirmar": true,
   "comentarioFecha": "Del Excel: «Mensual /Dentro de los primeros 3 días hábiles del mes» → del día hábil 1 al 3. Falta que la líder la confirme.",
   "insumo": "Base de control de Servicio odontológico",
   "entregable": "Confirmación informacion facturacion empleado correcta",
   "responsables": [
    "Yury Vanessa Gonzalez"
   ],
   "backup": "Lina Marcela Valencia",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "Oral Home",
   "observaciones": "",
   "riesgos": "1. Cobro errado de póliza 2. Omisión de cobros 3. Pérdida de ingresos del banco por facturación incompleta a los empleados 4. Quejas de los empelados asociadas a los cobros de sus pólizas de autos",
   "obligacion": "Si",
   "factores": "Omisión del analista / Ausencia del responsable sin respaldo capacitado"
  },
  {
   "id": "A133",
   "ramo": "Servicio odontológico",
   "proceso": "Facturación",
   "actividad": "Revision facturacion por filial",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 1,
    "hasta": 3,
    "habil": true
   },
   "fechaPorConfirmar": true,
   "comentarioFecha": "Del Excel: «Mensual /Dentro de los primeros 3 días hábiles del mes» → del día hábil 1 al 3. Falta que la líder la confirme.",
   "insumo": "Base planta empleados",
   "entregable": "Confirmacion que el empleado pertenece a la filial facturada",
   "responsables": [
    "Yury Vanessa Gonzalez"
   ],
   "backup": "Lina Marcela Valencia",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "Oral Home",
   "observaciones": "",
   "riesgos": "1. Cobro en filial errada 2. desconciliación contable",
   "obligacion": "Si",
   "factores": "Omisión del analista / no contar con planta de empleados o tener una desactualizada"
  },
  {
   "id": "A134",
   "ramo": "Servicio odontológico",
   "proceso": "Facturación",
   "actividad": "Entrega de facturacion al Analista de facturacion",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 1,
    "hasta": 31
   },
   "fechaPorConfirmar": true,
   "comentarioFecha": "Del Excel: «Mensual / De acuerdo con el cronograma del mes» → del día 1 al 31. Falta que la líder la confirme.",
   "insumo": "Facturacion recibida de Oral Home y verificada",
   "entregable": "Archivo Excel con la estructura de precobro. Facturas y notas crédito en formato PDF. Archivos XML correspondientes,",
   "responsables": [
    "Yury Vanessa Gonzalez"
   ],
   "backup": "Lina Marcela Valencia",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "Oral Home",
   "observaciones": "",
   "riesgos": "1. Mora con los pagos al aliado. 2. PQRS por demoras en el envío de las cuentas de cobro a los empleados 3. Cartera de exfuncionarios",
   "obligacion": "Si, por OS punto 2.1",
   "factores": "Novedades con el sistema de facturación de la aseguradora / Información que llega tarde por parte de la aseguradora / tiempo insuficiente para la entrega"
  },
  {
   "id": "A135",
   "ramo": "Servicio exequial",
   "proceso": "Facturación",
   "actividad": "Recibir listados de grupos familiares activos en PREVER",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 1,
    "hasta": 3,
    "habil": true
   },
   "fechaPorConfirmar": true,
   "comentarioFecha": "Del Excel: «Mensual /Dentro de los primeros 3 días hábiles del mes» → del día hábil 1 al 3. Falta que la líder la confirme.",
   "insumo": "Listados en excel de los grupos familiares vigentes en PREVER al cierre del mes inmediatamente anterior",
   "entregable": "Bases de datos listas para la conciliación",
   "responsables": [
    "Lina Marcela Valencia"
   ],
   "backup": "Juliana Zapata",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "PREVER",
   "observaciones": "",
   "riesgos": "1. No recibir oportunamente los listados con el detalle de los grupos familiares activos y que no se alcance a procesar dentro del crono grama establecido por el banco.",
   "obligacion": "Si",
   "factores": "Omisión del analista / tiempo insuficiente para la entrega / Ausencia del responsable sin respaldo capacitado"
  },
  {
   "id": "A136",
   "ramo": "Servicio exequial",
   "proceso": "Facturación",
   "actividad": "Conciliación de vigentes",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 1,
    "hasta": 3,
    "habil": true
   },
   "fechaPorConfirmar": true,
   "comentarioFecha": "Del Excel: «Mensual /Dentro de los primeros 3 días hábiles del mes» → del día hábil 1 al 3. Falta que la líder la confirme.",
   "insumo": "Listados en excel de los grupos familiares vigentes en PREVER y base de control de Servicio exequial",
   "entregable": "Correo con los hallazgos a PREVER y relación de los valores a facturar",
   "responsables": [
    "Lina Marcela Valencia"
   ],
   "backup": "Juliana Zapata",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "PREVER",
   "observaciones": "",
   "riesgos": "1. Empleados sin protección exequial. 2. Mascotas sin protección exequial. 3. Negación de servicios exequiales. 4. PQRS relacionadas con la no prestación de servicios",
   "obligacion": "Si",
   "factores": "Omisión del analista / tiempo insuficiente para la entrega / Ausencia del responsable sin respaldo capacitado"
  },
  {
   "id": "A137",
   "ramo": "Servicio exequial",
   "proceso": "Informes",
   "actividad": "Reporte de novedades manuales",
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
   "fechaPorConfirmar": true,
   "comentarioFecha": "Del Excel: «Quincenal / De acuerdo con el cronograma del mes (Anexo 1 - Primera y segunda quincena)» → entregas el 15 y el 30. Falta que la líder la confirme.",
   "insumo": "Base de control de Servicio exequial",
   "entregable": "Archivo plano txt Reporte concepto 2224",
   "responsables": [
    "Lina Marcela Valencia"
   ],
   "backup": "Juliana Zapata",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "PREVER",
   "observaciones": "",
   "riesgos": "2. Reprocesos operativos de nómina 3. Inconformidad y reclamaciones de los empleados",
   "obligacion": "Si",
   "factores": "Omisión del analista / tiempo insuficiente para la entrega / Ausencia del responsable sin respaldo capacitado / Fallas en el aplicativo de transferencia WinSCP / No tener acceso al WinSCP"
  },
  {
   "id": "A138",
   "ramo": "Servicio exequial",
   "proceso": "Facturación",
   "actividad": "Facturación filiales externas",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 1,
    "hasta": 7
   },
   "fechaPorConfirmar": true,
   "comentarioFecha": "Del Excel: «Mensual / Primera semana del mes» → del día 1 al 7. Falta que la líder la confirme.",
   "insumo": "Relacion de Facturas y Notas crédito y XML y base de control de exequias",
   "entregable": "Correo electrónico con Facturas, Notas crédito y XML",
   "responsables": [
    "Lina Marcela Valencia"
   ],
   "backup": "Juliana Zapata",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "PREVER",
   "observaciones": "",
   "riesgos": "1. Mora con los pagos a las asguradoras.",
   "obligacion": "Si",
   "factores": "Novedades con el sistema del aliado / Información que llega tarde por parte del aliado / tiempo insuficiente para la entrega"
  },
  {
   "id": "A139",
   "ramo": "Servicio exequial",
   "proceso": "Facturación",
   "actividad": "Recepcion facturas y XML y relacion de cobro",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 16,
    "hasta": 31
   },
   "fechaPorConfirmar": true,
   "comentarioFecha": "Del Excel: «Mensual / Segunda quincena del mes» → del día 16 al 31. Falta que la líder la confirme.",
   "insumo": "Correo con las facturas, notas créditos y XML",
   "entregable": "Revision detallada de la facturación",
   "responsables": [
    "Lina Marcela Valencia"
   ],
   "backup": "Juliana Zapata",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "PREVER",
   "observaciones": "",
   "riesgos": "1. No recibir oportunamente el detalle de la facturación y que no se alcance a procesar dentro del crono grama establecido por el banco. 2. Si no hay revisión se puede generar un cobro errado al empleado",
   "obligacion": "Si",
   "factores": "Omisión de las aseguradoras, novedades con el sistemas de faturación de las aseguradoras, novedades de envío o recepción del correo electrónico"
  },
  {
   "id": "A140",
   "ramo": "Servicio exequial",
   "proceso": "Facturación",
   "actividad": "Revision de relacion de facturacion aplicables por empleado",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 1,
    "hasta": 3,
    "habil": true
   },
   "fechaPorConfirmar": true,
   "comentarioFecha": "Del Excel: «Mensual /Dentro de los primeros 3 días hábiles del mes» → del día hábil 1 al 3. Falta que la líder la confirme.",
   "insumo": "Listados en excel de los grupos familiares vigentes en PREVER y base de control de Servicio exequial",
   "entregable": "Confirmación informacion facturacion empleado correcta",
   "responsables": [
    "Lina Marcela Valencia"
   ],
   "backup": "Juliana Zapata",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "PREVER",
   "observaciones": "",
   "riesgos": "1. Cobro errado de póliza",
   "obligacion": "Si",
   "factores": "Omisión del analista / Ausencia del responsable sin respaldo capacitado"
  },
  {
   "id": "A141",
   "ramo": "Servicio exequial",
   "proceso": "Facturación",
   "actividad": "Entrega de facturacion al Analista de facturacion",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 1,
    "hasta": 31
   },
   "fechaPorConfirmar": true,
   "comentarioFecha": "Del Excel: «Mensual / De acuerdo con el cronograma del mes» → del día 1 al 31. Falta que la líder la confirme.",
   "insumo": "Facturacion recibida y verificada",
   "entregable": "Cuadro en excel con la relación de facturación por filial. Facturas y notas crédito en formato PDF. Archivos XML correspondientes.",
   "responsables": [
    "Lina Marcela Valencia"
   ],
   "backup": "Juliana Zapata",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "PREVER",
   "observaciones": "",
   "riesgos": "1. Mora con los pagos al aliado.",
   "obligacion": "Si, por OS punto 2.1",
   "factores": "Novedades con el sistema de facturación del aliado / Información que llega tarde por parte del aliado / tiempo insuficiente para la entrega"
  },
  {
   "id": "A142",
   "ramo": "Asistencia médica domiciliaria",
   "proceso": "Informes",
   "actividad": "Reporte de novedades",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 1,
    "hasta": 3,
    "habil": true
   },
   "fechaPorConfirmar": true,
   "comentarioFecha": "Del Excel: «Mensual /Dentro de los primeros 3 días hábiles del mes» → del día hábil 1 al 3. Falta que la líder la confirme.",
   "insumo": "Novedades de inclusión, modificación y retiro recibidas durante el mes",
   "entregable": "2. Radicación de archivo de vigentes en ruta segura",
   "responsables": [
    "Lorena Valencia"
   ],
   "backup": "Manuela Zuluaga",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "Emermédica",
   "observaciones": "",
   "riesgos": "1. No recibir oportunamente el detalle de la facturación y que no se alcance a procesar dentro del crono grama establecido por el banco.",
   "obligacion": "Si",
   "factores": "Omisión del analista / tiempo insuficiente para la entrega / Ausencia del responsable sin respaldo capacitado"
  },
  {
   "id": "A143",
   "ramo": "Asistencia médica domiciliaria",
   "proceso": "Informes",
   "actividad": "Recepcion facturas y XML y relacion de cobro",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 1,
    "hasta": 5,
    "habil": true
   },
   "fechaPorConfirmar": true,
   "comentarioFecha": "Del Excel: «Mensual /Dentro de los primeros 5 días hábiles del mes» → del día hábil 1 al 5. Falta que la líder la confirme.",
   "insumo": "Relacion de Facturas y Notas crédito y XML",
   "entregable": "Revision detallada de la facturación",
   "responsables": [
    "Lorena Valencia"
   ],
   "backup": "Manuela Zuluaga",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "Emermédica",
   "observaciones": "",
   "riesgos": "1. No recibir oportunamente el detalle de la facturación y que no se alcance a procesar dentro del crono grama establecido por el banco. 2. Si no hay revisión se puede generar un cobro errado al empleado",
   "obligacion": "Si",
   "factores": "Omisión del prestador, novedades con el sistema de faturación del aliado, novedadesde envío o recepción del correo electrónico"
  },
  {
   "id": "A144",
   "ramo": "Asistencia médica domiciliaria",
   "proceso": "Informes",
   "actividad": "Revision de relacion de facturacion aplicables por empleado",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 1,
    "hasta": 5,
    "habil": true
   },
   "fechaPorConfirmar": true,
   "comentarioFecha": "Del Excel: «Mensual /Dentro de los primeros 5 días hábiles del mes» → del día hábil 1 al 5. Falta que la líder la confirme.",
   "insumo": "Base de control de Asistencia Médica Dominiciliaria",
   "entregable": "Confirmación informacion facturacion empleado correcta",
   "responsables": [
    "Lorena Valencia"
   ],
   "backup": "Manuela Zuluaga",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "Emermédica",
   "observaciones": "",
   "riesgos": "1. Cobro errado del plan 2. Omisión de cobros 3. Pérdida de ingresos del banco por facturación incompleta a los empleados 4. Quejas de los empelados asociadas a los cobros de su plan",
   "obligacion": "Si",
   "factores": "Omisión del analista / Ausencia del responsable sin respaldo capacitado"
  },
  {
   "id": "A145",
   "ramo": "Asistencia médica domiciliaria",
   "proceso": "Informes",
   "actividad": "Revision facturacion por filial",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 1,
    "hasta": 5,
    "habil": true
   },
   "fechaPorConfirmar": true,
   "comentarioFecha": "Del Excel: «Mensual /Dentro de los primeros 5 días hábiles del mes» → del día hábil 1 al 5. Falta que la líder la confirme.",
   "insumo": "Base planta empleados",
   "entregable": "Confirmacion que el empleado pertenece a la filial facturada",
   "responsables": [
    "Lorena Valencia"
   ],
   "backup": "Manuela Zuluaga",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "Emermédica",
   "observaciones": "",
   "riesgos": "1. Cobro en filial errada 2. desconciliación contable",
   "obligacion": "Si",
   "factores": "Omisión del analista / no contar con planta de empleados o tener una desactualizada"
  },
  {
   "id": "A146",
   "ramo": "Asistencia médica domiciliaria",
   "proceso": "Informes",
   "actividad": "Entrega de facturacion al Analista de facturacion",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 1,
    "hasta": 31
   },
   "fechaPorConfirmar": true,
   "comentarioFecha": "Del Excel: «Mensual / De acuerdo con el cronograma del mes» → del día 1 al 31. Falta que la líder la confirme.",
   "insumo": "Facturacion recibida de Emermédica y verificada",
   "entregable": "Archivo Excel con la estructura de precobro. Facturas y notas crédito en formato PDF. Archivos XML correspondientes,",
   "responsables": [
    "Lorena Valencia"
   ],
   "backup": "Manuela Zuluaga",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "Emermédica",
   "observaciones": "",
   "riesgos": "1. Mora con los pagos al aliado. 3. Cartera de exfuncionarios",
   "obligacion": "Si, por OS punto 2.1",
   "factores": "Novedades con el sistema de facturación de la aseguradora / Información que llega tarde por parte de la aseguradora / tiempo insuficiente para la entrega"
  },
  {
   "id": "A147",
   "ramo": "Asistencia médica domiciliaria",
   "proceso": "Informes",
   "actividad": "Conciliación de vigentes",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 22,
    "hasta": 31
   },
   "fechaPorConfirmar": true,
   "comentarioFecha": "Del Excel: «Mensual /Última semana del mes» → del día 22 al 31. Falta que la líder la confirme.",
   "insumo": "Listados en excel de los grupos familiares vigentes en Emermédica y base de control de Servicio exequial",
   "entregable": "Correo con los hallazgos a Emermédica",
   "responsables": [
    "Lorena Valencia"
   ],
   "backup": "Manuela Zuluaga",
   "coordinacion": "Operativa",
   "filial": "Empleados",
   "aseguradora": "Emermédica",
   "observaciones": "",
   "riesgos": "1. Empleados sin cobertura de la asistencia. 3. Negación de servicios de visita domiciliaria. 4. PQRS relacionadas con la no prestación de servicios",
   "obligacion": "Si",
   "factores": "Omisión del analista / tiempo insuficiente para la entrega / Ausencia del responsable sin respaldo capacitado"
  },
  {
   "id": "A148",
   "ramo": "Siniestros",
   "proceso": "Conciliación",
   "actividad": "Actualizar estados de base de siniestros generales",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 22,
    "hasta": 31
   },
   "fechaPorConfirmar": true,
   "comentarioFecha": "Del Excel: «Mensual/cuarta semana (Cualquier día de la cuarta semana)» → del día 22 al 31. Falta que la líder la confirme.",
   "insumo": "Consolidado de siniestros remitido por aseguradoras",
   "entregable": "Base de control generales actualizada",
   "responsables": [
    "Lizeth Johana Gomez Gomez"
   ],
   "backup": "Carolaine Pulido Ramirez",
   "coordinacion": "Servicio al Cliente",
   "filial": "Empleados",
   "aseguradora": "(AXA, Allianz y Sura)",
   "observaciones": "Actualizar reservas, pagos, cierres y aperturas",
   "riesgos": "Información desactualizada para seguimiento y reportes gerenciales",
   "obligacion": "Sí",
   "factores": "Bases incompletas, retraso de aseguradoras, errores de conciliación"
  },
  {
   "id": "A149",
   "ramo": "Siniestros",
   "proceso": "Informe siniestralidad",
   "actividad": "Consolidar informe de sinistralidad",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 22,
    "hasta": 31
   },
   "fechaPorConfirmar": true,
   "comentarioFecha": "Del Excel: «Mensual/cuarta semana» → del día 22 al 31. Falta que la líder la confirme.",
   "insumo": "Informe consolidado de siniestralidad",
   "entregable": "Informe validado y almacenado en OneDrive",
   "responsables": [
    "Carolaine Pulido Ramirez"
   ],
   "backup": "Lizeth Johana Gomez Gomez",
   "coordinacion": "Servicio al Cliente",
   "filial": "Empleados",
   "aseguradora": "Todos los productos",
   "observaciones": "Validar consistencia frente a periodos anteriores",
   "riesgos": "Información gerencial incorrecta y toma de decisiones con datos errados",
   "obligacion": "Sí",
   "factores": "No recepción de informes, inconsistencias en la información"
  },
  {
   "id": "A150",
   "ramo": "Siniestros",
   "proceso": "Conciliación",
   "actividad": "Conciliación de siniestros abiertos y con reserva",
   "periodicidad": "Mensual",
   "regla": {
    "tipo": "mensual",
    "desde": 1,
    "hasta": 7
   },
   "fechaPorConfirmar": true,
   "comentarioFecha": "Del Excel: «Mensual /primera semana (Miércoles)» → del día 1 al 7. Falta que la líder la confirme.",
   "insumo": "Consolidados de reservas y siniestros abiertos",
   "entregable": "Archivo conciliado y actualizado",
   "responsables": [
    "Carolaine Pulido Ramirez"
   ],
   "backup": "Lizeth Johana Gomez Gomez",
   "coordinacion": "Servicio al Cliente",
   "filial": "Empleados",
   "aseguradora": "Todos los productos",
   "observaciones": "Proceso en implementación",
   "riesgos": "Falta de control sobre exposición económica y casos pendientes",
   "obligacion": "Sí",
   "factores": "Información insuficiente de aseguradoras, ausencia de metodología de conciliación"
  },
  {
   "id": "A151",
   "ramo": "Siniestros",
   "proceso": "Conciliación",
   "actividad": "Reporte de pagos y aperturas",
   "periodicidad": "Semanal",
   "regla": {
    "tipo": "semanal",
    "dias": [
     5
    ]
   },
   "fechaPorConfirmar": true,
   "comentarioFecha": "Del Excel: «Semanal/ viernes» → cada viernes. Falta que la líder la confirme.",
   "insumo": "Actualizar estados de base de generales con Sura Vida",
   "entregable": "Base de control actualizada",
   "responsables": [
    "Yehimy Silvana Pinta Fernandez"
   ],
   "backup": "Carolaine Pulido Ramirez",
   "coordinacion": "Servicio al Cliente",
   "filial": "Empleados",
   "aseguradora": "Vida",
   "observaciones": "Actualización semanal para seguimiento oportuno",
   "riesgos": "Casos sin seguimiento o con estados incorrectos",
   "obligacion": "Sí",
   "factores": "Retraso en reporte de Sura, ausencia del responsable"
  },
  {
   "id": "A152",
   "ramo": "Siniestros",
   "proceso": "Seguimiento casos críticos",
   "actividad": "Seguimiento a casos críticos o VIP de siniestros",
   "periodicidad": "Diaria",
   "regla": {
    "tipo": "diario"
   },
   "fechaPorConfirmar": true,
   "comentarioFecha": "Del Excel: «Diario» → todos los días hábiles. Falta que la líder la confirme.",
   "insumo": "Reporte de casos críticos, escalados o VIP informados por aseguradoras y áreas internas",
   "entregable": "Base de seguimiento de casos críticos actualizada y gestión documentada",
   "responsables": [
    "Carolaine Pulido Ramirez"
   ],
   "backup": "Lizeth Johana Gomez Gomez",
   "coordinacion": "Servicio al Cliente",
   "filial": "Empleados",
   "aseguradora": "Aseguradoras",
   "observaciones": "Incluye seguimiento hasta cierre y validación de compromisos",
   "riesgos": "Afectación reputacional, escalamiento a dirección, insatisfacción del empleado y falta de oportunidad en la atención",
   "obligacion": "Sí",
   "factores": "Falta de reporte por parte de aseguradoras, ausencia del responsable, información incompleta"
  }
 ]
});
