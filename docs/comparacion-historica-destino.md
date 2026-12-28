# Comparación histórica con destino — solo lectura

Instantánea obtenida el **2026-12-28 a las 01:05:05 UTC** (27 de diciembre, 19:05 en Costa Rica), por autorización expresa del usuario. No se aplicaron migraciones, importaron registros, modificaron permisos ni publicaron cambios. `aplicable=false`.

## Método y privacidad

El comando independiente [compare-historical-readonly.mjs](../scripts/compare-historical-readonly.mjs) carga el paquete con el lector acotado existente y valida manifiesto, diccionario y relaciones. No importa el escritor archivístico, migrador, autenticación de la aplicación, DEMO, correo o Graph.

La conexión configura `default_transaction_read_only=on` y ejecuta una sola transacción `REPEATABLE READ READ ONLY`. Comprueba ambas propiedades antes de consultar. Las consultas son SELECT sobre metadatos, personas necesarias, catálogo y marcas; no se invocan casos de uso, bloqueos explícitos ni operaciones de escritura. PostgreSQL informó **18.7 (70668ff2)**. La consulta remota se ejecutó una vez; la ampliación del resumen se calculó después sobre esa misma instantánea local.

Las personas se buscan exclusivamente por identificación textual exacta. Se recuperan identificación, UUID y nombre/apellidos de las coincidencias; no correos, teléfonos, pólizas individuales, datos médicos, archivos o tokens. No se fusiona por nombres. Los lugares se comparan por toda la cadena padre/hijo, con normalización NFC y espacios; no se igualan por similitud, alias o nombre aislado. Incluso una ruta exacta sería una propuesta sin aprobar.

Los cinco artefactos privados están en `.local-postgres/reviews/historical-target-readonly-2026-12-27-01/`: `snapshot-destino.json`, `comparacion.json`, `personas.csv`, `lugares.csv` y `resumen.md`. Directorio 0700, archivos 0600, excluidos por Git. Los CSV neutralizan fórmulas; los JSON conservan literales. No publicar estos archivos. La [evidencia agregada](verificacion-comparacion-historica-destino.json) no incluye identificaciones ni UUID de personas.

## Resultado

| Ámbito | Comprobado | Consecuencia |
| --- | --- | --- |
| Principal | 135 convocatorias, 142 salidas, 531 inscripciones, 139 informes y 2132 revisiones | Coincide con la línea base de este lote; no son constantes del importador. Asistencia y fotos vacías. |
| Reserva | 398 inscripciones y 898 revisiones, separadas | Fuera del conjunto principal; sin relaciones principales archivísticas irresueltas o dependencia de reserva. |
| Personas | 145 identificaciones distintas, todas con exactamente una ficha actual | Cubren las 531 inscripciones. Cero ausencias o conflictos de duplicidad entre las identificaciones comparadas. No se auditó todo el padrón por nombres ni se aprobaron cambios de ficha/póliza. |
| Destino operativo | 201 personas, 199 pólizas; 0 solicitudes, salidas, inscripciones, informes, lugares y mensajes en outbox | No hay operaciones actuales con las cuales cruzar el lote. No clasificar las propuestas documentales como altas operativas listas para aplicar. |
| Lugares | Catálogo vacío, 77 nodos candidatos y 416 correspondencias documentales sin coincidencia | Son propuestas de revisión, no 77 altas autorizadas. Los 416 vínculos corresponden a campos de convocatorias/salidas/informes, no a lugares distintos. |
| Esquema | 0001–0009 registradas con checksum coincidente; 0010 pendiente, sin tablas archivísticas | El modelo archivístico existe solo en código/pruebas locales. No ejecutar db:migrate como parte de esta revisión. |
| Marcas archivísticas | No existe todavía `asvo_history.records` | Cero marcas observadas porque falta el esquema; no una consulta negativa a una tabla existente. |
| Marcas antiguas | 1 lote, 1961 registros; 0 referencias textuales compartidas con los registros del lote nuevo | No hay correspondencia aprobada entre espacios de referencias; no inferirla por persona/fecha/lugar. |

### Lugares que requieren revisión explícita

Todas las propuestas necesitan tipo, estado y aprobación de identidad/padre antes de crear o asociar. Hay dos nodos con aviso de homónimo/ruta incompleta: `Pueblo de Tortuguero` y `Limón — Pococí — Pueblo de Tortuguero`. La comparación no los une.

Otros literales exigen distinguir jerarquía de agrupación o actividad:

- `Área de Conservación Arenal Tempisque; Área de Conservación Tempisque` no se convierte automáticamente en un único padre.
- `Sector Prusia; Cráteres` no se desdobla ni se iguala automáticamente con `Sector Prusia`.
- `Estaciones de Conservacion de ASVO` puede representar una agrupación; no se aprueba como lugar padre por el separador.
- Los literales de centros educativos múltiples y apoyo a Humane World for Animals conservan su texto; no se transforman automáticamente en lugares físicos.

El CSV privado contiene las 77 rutas y avisos. La propuesta conserva, entre otras, `Área de Conservación Central — Parque Nacional Volcán Irazú — Sector Prusia`, sin crear sus fichas.

### Esquema y desconocidos

Se observaron columnas, nulabilidad, defaults, restricciones y triggers del destino. `registrations.received_at` permite null, pero tiene default `clock_timestamp()`; omitir el campo no conserva un desconocido. Cupo, modalidad y varios estados operativos siguen siendo obligatorios o tienen defaults que no constituyen evidencia histórica. `outing_reports.status` tiene default `finalizado`: no usarlo para clasificar un informe histórico.

El literal confirmado **Salida general (mantenimiento, colaboración en oficinas, ferias)** aparece en 31 registros con unidad y no está en el catálogo operativo. Los otros cuatro literales sí están. Se conserva la unidad documental; esto impide una conversión operativa automática, no invalida su conservación en el archivo diseñado. No se crea ni sustituye una unidad.

Los 922 hallazgos técnicos y 1663 aceptados del revisor no son 2585 errores de datos: incluyen incompatibilidades operativas y desconocidos históricos admitidos. La proyección archivística no detectó incidencias estructurales o relaciones irresueltas. Las decisiones cerradas permanecen cerradas; esta comparación no las reinterpreta.

Se inventariaron tres triggers no internos, habilitados, de protección de referencias de fotos. Se guardaron nombre/función/huella, no se ejecutaron. El checksum de migración no prueba por sí solo ausencia de deriva de todo el esquema; no se comparó exhaustivamente el catálogo contra una base recién creada.

### Marcas de la migración anterior

| Marcas | Cantidad | Estado observado |
| --- | ---: | --- |
| Personas | 167 | Destinos existentes, importado |
| Pólizas | 166 | Destinos existentes, importado |
| Convocatorias operativas / salidas | 329 + 329 | retirado_por_limpieza; destino ausente |
| Inscripciones | 837 | retirado_por_limpieza; destino ausente |
| Informes | 79 | retirado_por_limpieza; destino ausente |
| Informes pendientes / cola de revisión | 50 + 4 | Sin target_id |

Las **1574 referencias a destinos ausentes están marcadas retirado_por_limpieza**. Son consistentes con el retiro autorizado anterior, no evidencia de duplicados ni una orden de reparar/borrar/reutilizar marcas. Se conservaron intactas. Hay 333 referencias a destinos existentes y 54 marcas sin destino asignado.

La marca histórica `received-registration-reservations-v1` permanece registrada. Esta revisión no ejecuta esa transformación ni procesa comunicaciones. No existe `cron.job` en esta instantánea; ello no demuestra ausencia del cron de Vercel, workers externos o automatizaciones de proveedores, que no se consultaron.

## Verificación y límites

- Node 26.13.1 / npm 11.7.0 mediante `scripts/local-env.zsh`.
- 170 unitarias aisladas correctas; cinco nuevas sobre identidad textual, duplicados/ausencias, rutas/homónimos/ciclos, migraciones y marcas previas. Módulo puro añadido al denominador de cobertura; no se midió cobertura en esta etapa.
- 11 pruebas de archivos/CLI correctas, preservando la barrera del revisor sin red/escritores. El comparador nuevo es una herramienta remota explícita separada: no se atribuye esa barrera sin red a la herramienta que consulta PostgreSQL.
- TypeScript, contratos, lint y formato correctos; sintaxis del nuevo comando comprobada.
- Integridad del manifiesto/diccionario y huellas de los **106 archivos** comprobadas antes/después. Ninguna fuente modificada. Huella del paquete: `e769ad6c8f2a7ddcc703c6da15bd64dbc4046516f584f496a657e7516670bdbc`.
- Sin build/CUA o integración escritora nuevos: no se modificaron Next, componentes UI ni aplicación archivística. La evidencia SQL ficticia previa de etapa 4 permanece separada de esta lectura real.
- No es un respaldo, una prueba de recuperación, autorización de acceso institucional al archivo ni auditoría completa de RLS/grants. La capacidad de lectura del rol usado no aprueba permisos futuros de escritura. No se consultaron proveedores ni se probaron jobs externos.
- La instantánea es puntual. Una futura aplicación necesita otra revisión y revalidación transaccional de versiones/selecciones; estos CSV no son instrucciones ejecutables de importación.

## Repetición explícita

Solo con autorización de lectura del destino. Crear un nombre de salida nuevo bajo un padre existente y fuera del lote; el comando rechaza sobrescritura y no acepta opciones de aplicación:

```zsh
source scripts/local-env.zsh
node --env-file=.env.production.local scripts/compare-historical-readonly.mjs \
  --input '../outputs/migracion-final-asvo-2026/consolidado' \
  --output '.local-postgres/reviews/historical-target-readonly-NUEVA' \
  --namespace 'asvo-historico-2026'
```

No publicar credenciales ni artefactos privados. El comando exige el destino Neon configurado y verifica la sesión de solo lectura; no obtiene acceso a proveedores ni migra la base.

## Próximas decisiones

1. Revisar y aprobar el anexo de Lugares: nodos reales, padres, tipos/estado y correspondencias por campo; mantener sin vínculo lo no confirmado, si el contrato final lo admite.
2. Autorizar por separado preparación de 0010 y diseño del adaptador real con permisos mínimos, respaldo/recuperación y retención aprobada. El escritor actual sigue limitado a bases locales desechables; no saltar su guard.
3. Preparar un plan final confirmado sobre una instantánea nueva. Reserva y desconocidos continúan separados; ninguna coincidencia de esta etapa autoriza importar, modificar personas/pólizas o activar efectos operativos.

## Aclaraciones posteriores a esta instantánea

Las [decisiones confirmadas de lugares y destinos múltiples](decisiones-lugares-historicos.md) sustituyen los pendientes de Humane World for Animals, Cipancí y multiplicidad de destinos. Los 77 nodos son la propuesta mecánica anterior, no un catálogo final ni un número de altas aprobado. Las salidas conciliadas permanecen intactas; falta adaptar su representación técnica. Los artefactos originales de comparación no se modifican.
