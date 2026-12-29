# Publicación autorizada del informe diario del 70

El usuario autorizó publicar los cambios y aplicar las migraciones pendientes con respaldo previo, conservando los datos históricos. Esta intervención es posterior a las etapas locales: no convierte sus comprobaciones en verificaciones remotas ni repite la importación conciliada.

## Esquema y respaldo confirmados

El 29 de diciembre de 2026 se aplicaron **0021–0026** mediante el ejecutor numerado, con comprobación de destino, secuencia y checksums, bloqueo del ejecutor y transacciones por migración. Plan posterior: sin pendientes. Servidor PostgreSQL 18.7 de la aplicación; conexión del cliente con TLS 1.3 y certificado/hostname verificados. La observación de TLS del backend de Neon no equivale al tramo TLS verificado del cliente.

Respaldo custom completo de 6 581 042 bytes, permisos privados, SHA-256 `5ffbb3335a0181784b715cdc60cc86f9be7e1b51875d4ffe45fb1208a7dde20d`; índice legible con pg_restore. Se probó restauración en un clúster PostgreSQL 18.7 local, socket Unix privado y sin puerto de red. Se verificaron conteos y huellas de las **74 tablas originales**; coincidencia completa. Para el ensayo local se omitieron propiedad/ACL al restaurar; el respaldo conserva esos metadatos originales. El clúster temporal fue retirado.

La comparación antes/después en producción de todas las columnas anteriores de esas 74 tablas fue idéntica. Las nuevas tablas de declaraciones, resoluciones y acciones por día quedaron vacías: no se rellenaron informes, asistencia, horas ni documentos históricos. No se ejecutaron importación, Graph, correo, semillas, limpieza de imágenes ni cambios de permisos.

Los archivos del respaldo, recibos detallados y diagnósticos privados permanecen fuera del repositorio en `../outputs/respaldos-privados-informe-70/2026-12-29-publicacion/`. No subirlos a GitHub. El cliente libpq 19 usó verify-full y channel binding requerido; no se cambió el runtime local fijado.

0026 queda deliberadamente NOT VALID respecto de filas históricas anteriores, con mínimo 1 h aplicado a nuevas escrituras. No ejecutar validación masiva ni corregir ceros anteriores automáticamente. Los formatos anteriores permanecen summary_v1/general_v1; nuevos informes usan registro diario y acciones por fecha. Los campos nuevos son compatibles con los lectores anteriores mientras se completa el despliegue.

## Código y verificación

Alcance preparado: informe del 70, conciliación diaria, Trayectoria/métricas parciales y componentes estrictamente necesarios; pruebas y documentación de sus etapas. Se excluyen .codex, respaldos, entornos y archivos locales ajenos de preparación histórica.

Tipos, lint, formato configurado, contratos y compilación Next aislada con comprobaciones HTTP/Auth.js/cron/server-only correctos antes de publicar. 242 unitarias y pruebas SQL locales daily-report/daily-conciliation/schema-migrations vigentes; evidencia CUA local desktop/celular y persistencia ficticia en el [rediseño](rediseno-informe-diario-70.md). Escáner del diff seleccionado: cero hallazgos; no certifica ausencia universal de secretos.

La rama de producción es main. El commit funcional `df0c2406d4f961e693703a47ec60eca0bf3a9f76` se subió a GitHub y Vercel confirmó estado **success** en [el despliegue del informe](https://vercel.com/asvo-coordinacion/coordinacion-asvo/kSRw26ND3YoMXotFeA6Wk7a3w2Bt). Lecturas HTTP posteriores: portada, Coordinación y `/api/auth/providers` responden 200. La ruta del informe rechaza un enlace ficticio inválido y sirve el CSS nuevo del índice/filas compactas; sin consultar enlaces privados reales ni efectuar guardados. [Recibo agregado](publicacion-informe-diario-70.json).

## Verificación posterior en producción: Junquillal

El 29 de diciembre de 2026, con autorización explícita, se generó un enlace privado para el 70 ya asignado a Junquillal mediante la acción habitual de Coordinación, sin enviar correo. La generación reemplazó el enlace activo anterior: el total pasó de uno a dos y se mantuvo un solo enlace activo. Se creó la auditoría correspondiente. No se incluyen tokens ni enlaces privados en esta documentación.

Se abrió el consumidor real del informe en producción y se navegó entre secciones y fechas, sin modificar campos ni pulsar Guardar borrador o Finalizar. Evidencia nueva de navegador, separada de las pruebas locales anteriores:

| Comprobación | Resultado y alcance |
| --- | --- |
| Desktop 1366×900 | Índice abreviado de ocho días, del 20 al 27 de diciembre de 2026. «…» abrió el selector con las ocho fechas. |
| Navegación por fechas | Inspeccionados el día 1, el día 4 y el día 8; salto al día intermedio desde el selector y al último desde el índice. Sin botón independiente «Elegir fecha». |
| Participación y horas | La única persona confirmada, incluida su asignación como 70, aparece marcada en los días inspeccionados con 8 h; control habilitado con mínimo 1 y máximo 24. Su inscripción abarca todo el periodo. No se alternó la casilla ni se editaron horas. |
| Celular 390×844 | Índice compacto y último día accesibles; anchura del documento igual a la del viewport, sin desbordamiento horizontal detectado. Se restableció el viewport al finalizar. |
| Ausencia de guardados y envíos | Comparación SQL de solo lectura antes/después: conteos y huellas idénticos en informes, declaraciones diarias, acciones por día, inscripciones, salidas, outbox y correo demo. Un enlace nuevo y una entrada de auditoría adicionales. |

El recibo privado local de la comprobación permanece en `.local-postgres/reviews/junquillal-report-check.json` (ventana 14:59:47–15:04:47 UTC), junto al verificador de solo lectura; no se publica. Este apartado registra la evidencia agregada, sin datos de contacto ni identificadores personales.

**Pendiente:** comprobar en producción un informe con varias personas y fechas individuales distintas, incluidas fechas flexibles. Junquillal tiene fechas fijas y una única inscripción para todo el periodo; su verificación no demuestra la inclusión/exclusión diferenciada por persona. Realizar esa comprobación sin modificar datos para fabricar el caso y sin guardar el informe. La evidencia local con fixtures sigue siendo independiente.

## Límites conservados

Sin prueba de guardado real de informes en producción. Se utilizó un enlace privado real únicamente para la inspección autorizada de Junquillal; su contenido no se reproduce en la documentación. La comprobación remota con fechas individuales distintas sigue pendiente. Lectores hablados, dispositivos físicos, matriz ampliada, horas superpuestas entre salidas, infraestructura/retención y primera CI remota siguen sus tareas independientes. El workflow conserva disparo manual: publicar no lo activa ni ejecuta. Un rollback de código no revierte migraciones ni datos.
