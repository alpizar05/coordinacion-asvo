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

Pendiente de registrar ejecución confirmada. Publicación, respaldo privado, migración 0018 y aplicación del plan exacto. Conservar los siete vínculos anteriores y los originales. La interfaz general para registrar nuevos casos no concretados y sus motivos queda fuera de esta regularización histórica. No se afirma verificación con lectores hablados ni una matriz visual completa.
