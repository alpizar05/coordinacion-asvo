# Ejecución autorizada de Lugares e historia en producción

Fecha: **28 de diciembre de 2026**. Ejecución manual autorizada por el usuario con su identidad existente de Coordinación general; rol revalidado en el servidor sin crear ni ampliar permisos. La pausa anterior queda levantada únicamente para este lote y esta ejecución.

## Resultado confirmado

| Alcance | Confirmado en PostgreSQL |
| --- | ---: |
| Migraciones nuevas | 0010–0014 |
| Lugares activos, con padres y tipos confirmados | 93 |
| Convocatorias históricas | 135 |
| Salidas históricas | 142 |
| Inscripciones principales | 531 |
| Informes históricos | 139 |
| Revisiones principales | 2132 |
| Inscripciones documentales de reserva | 398 |
| Revisiones de reserva | 898 |
| Total de documentos originales | 4375 |
| Correspondencias de lugares | 1345 |
| Vínculos terminales de lugares | 1352 |
| Asignaciones desconocidas, conservadas sin destino | 32 |

Principal: **3079 documentos**. Reserva: **1296**. Los 929 vínculos de inscripciones reutilizan personas existentes por identificación exacta (531 principales y 398 de reserva); no se crearon personas ni pólizas. Los 398 documentos de inscripción reservados permanecen sin salida inventada. Los 139 responsables de informe corresponden a su inscripción, identificación y salida.

La conservación se realiza en **asvo_history**, separada de las tablas operativas. **La historia no aparece automáticamente en el catálogo público, en las listas operativas o en Trayectoria:** la consulta del archivo desde la interfaz es una implementación pendiente. No se crearon convocatorias operativas ni se acreditó asistencia. El catálogo real de Lugares sí contiene las 93 fichas.

## Publicación y respaldo

Se publicaron los commits de implementación db56229efe5f1753a93dc36ecc0a7f3dd43fdf5c y corrección de cliente de respaldo **cb56bfacc3e9dc63e6e197b360359e689958f736**. Vercel confirmó despliegue exitoso del segundo: [despliegue](https://vercel.com/asvo-coordinacion/coordinacion-asvo/A7bW6shAhoC99vCCS18489H64Uhb). No se activaron workflows.

Antes de escribir se generó un respaldo completo de PostgreSQL en formato custom, con TLS verify-full. El cliente local empaquetado 18.7 carecía de SSL; se detuvo ese intento y se utilizó el cliente instalado **pg_dump/pg_restore 19.0** de Homebrew. La versión de Neon y del servidor local de restauración siguió siendo **18.7**. No se rebajó la validación TLS. La corrección se publicó y la aprobación se vinculó nuevamente a las huellas exactas del código y del respaldo.

La restauración se probó realmente en un clúster privado local desechable: **39 tablas, 395 restricciones, todas las huellas de filas coincidentes y cero diferencias**. Se usó no-owner/no-privileges en el clon; no se restauró sobre producción. El clúster fue retirado después de verificarlo. El dump conserva sus propietarios/ACL originales y permanece privado; no se publicó información personal, credenciales, instantáneas o tokens.

Artefactos privados: .local-postgres/production-history-execution-2026-12-28/, carpeta 0700 y archivos de respaldo/resultados 0600. Respaldo válido: backups/asvo-before-history-tls.dump. Los intentos iniciales de cero bytes no son respaldos válidos. El recibo enlaza su SHA, aprobación y evidencia efectiva de restauración. Conservar el respaldo hasta una decisión explícita de retención; no hay eliminación automática.

## Ejecución y verificación

Orden confirmado: schema → places → principal → reserva → links. Cada fase fue revisada y confirmada por su huella. El catálogo usa commits duraderos por ficha; principal y reserva usan sus transacciones y checkpoints propios, y los vínculos se cerraron atómicamente. Una ejecución completa, un lote principal, un lote de reserva, 95 eventos del catálogo y tres eventos de fase; sin lotes duplicados.

El primer intento principal devolvió fallo sin commit; una consulta posterior confirmó cero documentos principales/reservados. Durante la recuperación hubo timeout de conexión y se constató una fecha de arranque nueva de Neon, sin atribuir una causa definitiva que el error original no registró. El paquete completo pasó después en un clon privado desechable restaurado del respaldo (48382 consultas, cuatro fases), eliminado al terminar. Se reanudó el mismo lote/código, con observabilidad técnica sin valores personales y prevención temporal de suspensión del equipo; no se alteraron las reglas ni se normalizaron datos para superar el fallo.

El cotejo posterior usó REPEATABLE READ READ ONLY y TLS verify-full. Comparó **los 4375 raw originales**, identidad, referencia y ámbito; los campos proyectados principales y de reserva; las 398 asignaciones documentales de reserva; los 93 nombres/tipos/estados/padres/alias/intenciones/UUID/versiones; las 1345 correspondencias y sus 1352 vínculos/versiones/snapshots. Los 32 desconocidos conservan cero destinos imputados. Los 106 archivos fuente fueron cotejados por huellas y permanecen intactos.

Las **35 tablas públicas previas ajenas al cambio** mantuvieron conteos y huellas completas, incluidas 201 personas, 199 pólizas, permisos, unidades, fotos, marcas de importación anterior y colas. También se conservaron íntegros los 1968 eventos de auditoría anteriores y los registros de migración 0001–0009. Solo se añadieron las cinco migraciones, 93 fichas y sus 93 cambios/eventos de auditoría previstos. Las tablas operativas, fotos nuevas, asistencia, enlaces privados y outbox permanecen sin registros nuevos. No se invocaron Graph, SharePoint ni workers de correo.

Evidencia agregada sin datos personales: [verificación de ejecución](verificacion-ejecucion-produccion-historia.json). Detalles privados: verification-final.json, restore-test.json, backup.receipt.json y results/*-execution.json.

La evidencia automatizada previa sigue disponible en [preparación del ejecutor](verificacion-preparacion-produccion-historia.json): 201 unitarias, 17 contratos/CLI, nueve controles CI locales, E2E SQL y regresiones de archivo/catálogo, tipos, calidad, contratos y build protegido. Durante la publicación se repitieron los controles de CI/secrets/formato pertinentes y los controles de la corrección del cliente; no se presentan como una repetición completa de todas las suites tras importar. La ejecución real y el cotejo SQL posterior aportan evidencia adicional de persistencia, no CUA ni accesibilidad.

## Límites y seguimiento

- Implementar lectura/consulta del archivo histórico, su reserva y vínculos desde la interfaz; acordar recorridos y permisos de presentación sin convertir el archivo en operaciones.
- La política institucional de retención, privilegios mínimos de infraestructura, CI remota, lectores hablados, dispositivos físicos y matriz visual ampliada conservan sus pendientes independientes. No se modificó infraestructura ni permisos efectivos de proveedores.
- No se promete reversión automática. Para deshacer datos, detener procesos y preparar una restauración controlada del respaldo y un cambio de conexión autorizado. No borrar ledgers ni cambiar namespace para reintentar.
- Los informes anteriores describen etapas locales y previsualizaciones históricas: sus frases de «sin publicación/importación» siguen referidas a esas fechas. Este informe es la referencia vigente de la ejecución real.
