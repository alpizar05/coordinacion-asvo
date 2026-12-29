# Reconocimiento de las 327 participaciones históricas completadas

## Criterio

Coordinación autorizó reconocer las 327 inscripciones de reserva cuyo **estado original es `completada`**. El valor normalizado `estado=confirmada` del lote se conserva, pero ya no oculta esa finalización en la presentación.

La clasificación se calcula en el lector SQL compartido: entidad inscripciones, ámbito reserva, estado original completada, sin vínculo operativo. Una corrección explícita del estado de gestión conserva su prioridad; una edición de observaciones no elimina la clasificación. No se deduce finalización por fechas, narraciones, interés de 70 o pertenencia a una reserva. Las 531 inscripciones principales mantienen su tratamiento vigente.

Los documentos se muestran como **completada**, con la procedencia «Participación histórica completada · estado original». El encabezado de gestión utiliza la misma clasificación visual, sin modificar sus valores internos, validaciones o reglas de negocio. La sección de originales conserva ambos estados exactamente como fueron conciliados.

## Conteos y no duplicación

- Resumen / Historia conciliada: contador de participaciones históricas completadas, separado de los conteos documentales.
- Solicitudes de inscripción históricas: estado por documento y contador de todos los resultados filtrados, no solo la página visible.
- Trayectoria: contador por persona en el resumen de participaciones y en la sección histórica; respeta permisos y paginación.
- Se cuenta cada identidad documental distinta, usando la última versión del lote. No se multiplican participaciones por revisiones o destinos.
- Una inscripción vinculada a una salida operativa se cuenta allí y se excluye de la clasificación/conteo histórico y de la lista histórica de Trayectoria. No se fusionan documentos por similitud de nombres, fechas o lugares.

No se crea una salida por cada inscripción ni se incorpora este número al contador de salidas con asistencia acreditada mediante informes. La finalización histórica tiene un indicador propio. No se inventan informes, asistencia, días u horas; se mantienen canceladas, confirmadas y desconocidos. Las cuatro jornadas de Xinia continúan fuera del alcance por instrucción del usuario.

## Evidencia local

Node 26.13.1 y PostgreSQL 18.7 mediante `scripts/local-env.zsh`:

- Ocho unitarias de lectura/presentación.
- Veinte controles SQL nuevos con fixtures: estado completado/normalizado, originales sin cambios, encabezado de gestión coherente, exclusión de principales, canceladas, confirmadas antiguas y desconocidos; conteo de 27 participaciones en dos páginas; filtros; permisos; Trayectoria de Administración; vínculo operativo que reduce el conteo a 26 sin duplicar la participación; huellas originales, asistencia, informes y cola intactos.
- Cuarenta y tres controles SQL de lectura histórica y dieciocho de regularización sin regresiones. Clúster desechable retirado.
- TypeScript y lint aprobados. No se repitieron suites ajenas al cambio.

Comando: `source scripts/local-env.zsh`; `node --test --import ./tests/unit/register.mjs tests/unit/historical-reading.test.mjs`; `node tests/registry-import/run-local.mjs historical-completion historical-reading historical-regularization`.

## Cotejo de producción sin escrituras

Los lectores nuevos se probaron en transacciones de solo lectura contra el destino verificado: **327 inscripciones completadas, las 327 vinculadas a una persona, cero participaciones completadas con vínculo operativo duplicado**. Las once confirmadas regularizadas conservan sus vínculos operativos. El archivo mantiene 4375 documentos y 929 inscripciones (531 principales y 398 de reserva).

El conteo sigue siendo 327 tanto en la primera como en la última página. Un detalle representativo conserva los originales `estado=confirmada` y `estado_original=completada`, y muestra completada en su presentación; su Trayectoria reconoce dos participaciones históricas completadas.

No se ejecutaron migraciones, importaciones, UPDATE/INSERT, generación de enlaces, cargas ni correos. La evidencia privada de consulta permanece fuera del repositorio y no almacena nombres, correos o identificaciones en el informe público.

## Publicación y límites

Vercel confirmó el despliegue de `168a48ea9dd29f88fc07a86966246963f67431bf`. CUA de producción, Chrome con sesión Coordinación general y viewport 1710×951: Resumen y listado muestran 327; detalle y encabezado de gestión muestran completada; Trayectoria representativa muestra contador 2 y dos documentos completados, sin desbordamiento horizontal. Se consultó sin guardar datos. [Recibo agregado](verificacion-participaciones-historicas-completadas.json). No se ejecutó matriz móvil exhaustiva. Este trabajo no completa el módulo general de reportes/estadísticas, ni certifica accesibilidad integral, lectores hablados o dispositivos físicos.

## Actualización posterior: curso de cartografía

El adjunto confirmado por el usuario identifica 16 de las 327 participaciones como formación completada en Pico Blanco. La consulta distingue ahora **311 participaciones de voluntariado y 16 participaciones de curso**, conservando el total original completado y sin inventar asistencia. Los cuatro documentos sin estado de Xinia se retiraron de vistas y conteos mediante auditoría; no afectaban las completadas. [Aplicación y evidencia](curso-cartografia-y-retiros.md).
