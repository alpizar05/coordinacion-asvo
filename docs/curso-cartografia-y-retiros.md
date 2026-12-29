# Curso de cartografía y retiro de cuatro documentos sin estado

## Alcance confirmado

El usuario proporcionó 17 solicitudes del Curso de cartografía del 17/05/2026 y pidió retirar los cuatro registros de Xinia sin estado. El cotejo de solo lectura encontró **17 coincidencias exactas**, usando identificación textual de nueve dígitos, fecha y recepción original en Costa Rica (UTC−06:00). No se unieron personas por nombre ni se importaron teléfonos, correos, restricciones alimentarias o pólizas del adjunto. Los datos de las personas no se modifican.

El archivo es texto tabulado de 17 columnas, con comillas literales en encabezados. Se conserva íntegro y su SHA256 enlaza la evidencia privada. Contiene **16 solicitudes originalmente completadas y una cancelada por voluntariado (Álvaro)**. La de Álvaro ya estaba clasificada y asociada: se conserva esa corrección, sin otra inscripción o evento. Las otras 16 reciben categoría Curso y el mismo destino existente ACC → Zona Protectora Cerros de Escazú → Cerro Pico Blanco.

## Estados y contadores

Un curso originalmente completado debe mostrarse como completado, conservando su estado original, separado del voluntariado. La corrección no cambia el estado normalizado del lote ni acredita asistencia certificada. Se distingue el indicador `courseCompleted` y el contador `completedCourses` del contador de voluntariado `completedHistorical`, tanto en Resumen como en listados y ficha personal.

El resultado previsto del cotejo confirmado es **311 participaciones históricas de voluntariado completadas + 16 participaciones de curso completadas**; el total documentado originalmente como completado sigue siendo 327. La cancelación de Álvaro permanece.

## Retiro de Xinia

Registros exactos:

- `INS-HIS-XINIA-EMP-20260321`.
- `INS-HIS-XINIA-EMP-20260612`.
- `INS-HIS-XINIA-EMP-20260710`.
- `INS-HIS-XINIA-EMP-20260717`.

La migración **0020_historical_withdrawals** agrega una marca auditada de retiro. No borra ni modifica las fuentes inmutables. Los cuatro documentos y sus **12 revisiones dependientes** dejan de aparecer en vistas, acceso directo, Trayectoria y conteos de la aplicación. Las demás inscripciones de Xinia, incluidas las canceladas, se conservan.

El servicio revalida Coordinación general contra la base, persona exacta, revisión, versión, reserva, ausencia de estado original/actual y ausencia de vínculos operativos o informes. El retiro de los cuatro registros es transaccional; reintentos y ejecuciones concurrentes no duplican marcas o auditoría. Un estado conocido o una versión distinta detienen el lote.

Los originales continúan almacenados: 929 inscripciones de fuente y 3030 revisiones. La consulta activa pasa a **925 inscripciones (531 principales + 394 de reserva)** y **3018 revisiones (2132 principales + 886 de reserva)**. No se presenta la conservación del archivo original como si siguieran activas las cuatro retiradas.

## Pruebas

Node 26.13.1 y PostgreSQL 18.7 local desechable, fixtures ficticios: 15 controles SQL de retiros, 22 de categoría/curso, 43 de lectura y 20 de finalización histórica. Cubren permisos reales, persona distinta, estado conocido, versión obsoleta, rollback del lote, concurrencia, reintento, exclusión de revisiones dependientes y conservación de fuentes, personas, cancelaciones y correo. TypeScript, lint, fronteras server-only y compilación aislada correctos. Fixtures retirados.

Comando: `source scripts/local-env.zsh`; `node tests/registry-import/run-local.mjs historical-withdrawals activity-category historical-reading historical-completion`.

## Aplicación y límites

Aplicación confirmada el **29/12/2026 a las 05:56 UTC** (28/12 en Costa Rica). Respaldo privado previo de 6.570.112 bytes, SHA256 `4a6cb4047866edcf6158fd63c0fe6893e8cea42c0d5cd063e16cb5cf1a1b8820`; estructura legible con `pg_restore --list`, sin una nueva prueba de restauración. Migración `0020_historical_withdrawals`, checksum `9d4cfd6467209ef3910caca4e816521d8ae72e35aff2353baf936aca7a62892b`.

Resultado verificado en producción: **17 solicitudes del curso (16 completadas, una cancelada), 16 clasificaciones nuevas y la corrección previa de Álvaro conservada**; cuatro retiros y 12 revisiones dependientes fuera de las vistas. **925 inscripciones activas, 311 participaciones históricas de voluntariado completadas, 16 participaciones históricas en cursos completadas y 3018 revisiones activas**. El archivo original mantiene sus 4375 documentos (3079 principales y 1296 de reserva), incluidas las cuatro fuentes retiradas. Se cotejaron 70 tablas protegidas y la corrección anterior de Álvaro sin cambios. Un evento de gestión por cada una de las 16 correcciones y un evento de auditoría por retiro; cero nuevas inscripciones, salidas o mensajes.

Las intenciones y resultados por registro permanecen en el diario privado `.local-postgres/pico-course-roster/`, junto con el respaldo y la evidencia de coincidencias; no se publican identificaciones, contactos, pólizas ni datos alimentarios del adjunto.

Publicación funcional `af1c28304b0d97204de079c0b99872a8cbefa499` confirmada por Vercel. Verificación CUA de solo lectura en producción: Solicitudes → Historia conciliada → categoría Curso muestra 17 filas, 16 completadas y la cancelación de Álvaro, todas asociadas a Cerro Pico Blanco el 17/05/2026; el contador separa 16 participaciones en cursos de cero de voluntariado en esos resultados. Buscar `INS-HIS-XINIA-EMP` en Reserva documental muestra cero registros. La búsqueda sin restringir ámbito conserva correctamente un documento principal distinto (`INS-HIS-XINIA-EMP-20260711`), que no forma parte de los cuatro retiros autorizados. Esta comprobación verifica resultados publicados, no una matriz visual móvil ni lectores hablados. Se conservan las 95 fichas de lugares, 29 salidas no concretadas y demás registros anteriores. No se crean personas, pólizas, salidas, inscripciones, informes ni comunicaciones.

La exclusión afecta la consulta de la aplicación, incluso la proyección documental original; los originales almacenados quedan disponibles para auditoría y respaldo. No se implementa en esta etapa una interfaz general de eliminación/restauración. Lectores hablados, dispositivos físicos y la matriz visual completa permanecen independientes de las pruebas SQL.
