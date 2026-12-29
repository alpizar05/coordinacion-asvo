# Solicitudes históricas no concretadas

## Decisión de Coordinación

Agrupar las inscripciones canceladas sin vínculo por el mismo conjunto de lugares canónicos y periodos solicitados que se superponen. Usar el inicio mínimo y el regreso máximo de cada grupo. No fusionar periodos solamente consecutivos ni sectores diferentes. La regla fue confirmada explícitamente por el usuario.

La revisión de las 49 inscripciones pendientes produjo **29 grupos con 48 inscripciones**. Una permanece fuera: `INS-9C9A78BE9C049045`, 17/05/2026, por lugar no documentado. El cotejo de solo lectura no encontró salidas existentes con el mismo destino y periodo completo. Las correspondencias conciliadas y el caso San Pedrillo 13–20 de octubre permanecen separados de otras fechas.

Ejemplos: Caño Negro 29–31/08/2026, dos solicitudes; Volcán Turrialba 21–23/08/2026, tres; Carara 22–25/10/2026, cuatro. Las fechas de cada inscripción se conservan, aunque el periodo de la convocatoria sea más amplio.

## Representación

Estado terminal **no concretada**: no aparece en el catálogo público, no recibe inscripciones, no se cuenta como completada, no acredita asistencia y no genera informes pendientes. El motivo específico no se deduce de las cancelaciones. La falta de participantes es un ejemplo de causa posible, no un dato probado de todos los grupos.

Las salidas se consultan en las vistas operativas habituales con filtro de estado. Las inscripciones originales se vinculan mediante `asvo_history.cancelled_associations`; no se copian a `public.registrations`, ni se cambian sus estados o fechas. El archivo conciliado permanece inmutable y Trayectoria conserva cada inscripción una vez.

Migración aditiva **0018**: permite `unit`, `capacity` y `flexible` desconocidos únicamente para el estado terminal nuevo. La restricción mantiene obligatorios estos datos para los demás estados y conserva el límite positivo de cupo cuando esté informado. No asigna unidades por defecto, no deduce cupos de solicitudes canceladas ni presume fechas fijas. La interfaz muestra los desconocidos explícitamente. Organización y actividad se presentan como no documentadas, sin atribuir una organización o actividad concreta.

`lib/unrealized-history-plan.mjs` contiene la agrupación pura. `lib/unrealized-history.ts` revalida autorización en base, revisiones, versiones, estados, lugares, duplicados y selección dentro de la transacción. El plan tiene huella y recibo duradero; bloqueos serializan aplicaciones y reintentos sin duplicaciones. Auditoría y vínculos se confirman con la creación. No hay Graph, correo, carga, asistencia ni informes en este caso de uso.

## Verificación local

Node 26.13.1 y PostgreSQL 18.7 desechable. Cinco unitarias de agrupación; 18 comprobaciones SQL nuevas y 19 de regresión de asociaciones. Se verificaron superposición transitiva, destinos distintos, desconocidos, permisos, versión desactualizada, rollback, concurrencia, reintentos, preservación de estados, datos originales, personas, correo, informes y asistencia; la base rechaza abrir estas salidas con datos obligatorios desconocidos.

Comandos: `source scripts/local-env.zsh`; `node --test --import ./tests/unit/register.mjs tests/unit/unrealized-history.test.mjs tests/unit/workflow-transitions.test.mjs`; `node tests/registry-import/run-local.mjs unrealized-history cancelled-associations`.

## Producción y límites

Ejecución confirmada el **29/12/2026 a las 04:30 UTC** (28/12 en Costa Rica). Vercel desplegó `3982777b28a26e752dfc48bedb92f6ce43490862`. Respaldo privado previo de 6.539.489 bytes, validado estructuralmente con `pg_restore --list`; no se repitió restauración. SHA256 `f62dc558c3c7d915561f4bfe5137058e6758cf23c52ea4b1bf4ed342b9a465d9`.

Migración **0018** aplicada, checksum `bf3b0eea65e2b5cd1ae2ac3f815b3d16711b34b51fff84fc351aa548bfd7ef81`, con huellas de las 72 tablas anteriores intactas. Aplicación atómica del plan `f33d105610e3dba06a9905da6179a80cace1e56d64c7efb28a0a392323d23146`: **29 convocatorias y sus 29 salidas, 48 vínculos**. Se preservaron 66 tablas protegidas y todas las filas anteriores de las tablas donde se agregaron registros, incluidos los siete vínculos previos. Sin nuevas inscripciones operativas, informes, asistencia ni mensajes. Las 56 cancelaciones conservan su estado: 55 vinculadas y una sin lugar pendiente. Las 327 participaciones históricas completadas mantienen su conteo.

Lectura productiva confirmó Caño Negro del 29–31/08/2026 con dos solicitudes. CUA en Chrome autenticado comprobó sus cancelaciones individuales y el listado filtrado con **29 de 36 convocatorias**. La comprobación detectó una fecha límite derivada y un bloque operativo vacío inapropiados para este estado: corrección de presentación para mostrar fecha límite no documentada, visibilidad cerrada y número de solicitudes vinculadas; no requirió otra escritura de datos. Los artefactos privados y el respaldo permanecen en `.local-postgres/unrealized-history/`, excluidos de Git. La interfaz general para registrar nuevos casos no concretados y sus motivos queda fuera de esta regularización histórica. No se afirma verificación con lectores hablados ni una matriz visual completa.

## Actualización posterior del único caso excluido

El usuario confirmó que la inscripción del 17/05/2026 corresponde a un **curso en Pico Blanco**. Se resolvió su lugar y categoría mediante una corrección de gestión conservando su cancelación y originales. No se agregó una trigésima salida no concretada. [Aplicación y evidencia](ajuste-curso-pico-blanco.md).
