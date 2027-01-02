# Agrupaciones históricas aprobadas y Curso de Pico Blanco

## Alcance

Autorización expresa: aplicar las 81 agrupaciones de la propuesta de 310 inscripciones y reunir las 17 del Curso de Pico Blanco. El plan tiene 82 actividades y 263 inscripciones existentes: 246 en las 81 agrupaciones y 17 en el curso. Los otros 47 documentos quedan pendientes: 20 requieren revisión de agrupación, 11 carecen de lugar suficiente y 16 tienen candidatos existentes con conflictos o ambigüedades.

La propuesta original conserva la huella `df859f874951181edcd99bd506bd7cbc47864db604cec33c6e6ee280fe3e6238`. El plan aprobado es independiente de los archivos conciliados; no reimporta ni modifica fuentes.

## Representación

La migración aditiva `0029_approved_historical_groups` incorpora recibos duraderos, actividades agrupadas y vínculos únicos a inscripciones existentes. Identificadores estables por ejecución, entidad y referencia; revisión y versión de cada fuente quedan registradas. Las agrupaciones se presentan en Convocatorias y Salidas, y sus inscripciones en Solicitudes. Los detalles enlazan las fichas y la gestión histórica de las mismas inscripciones.

Esta capa conserva los desconocidos: no presupone unidad, cupo, modalidad ni estado de planificación de la actividad. Las fechas del grupo son el intervalo aprobado; cada inscripción conserva sus fechas y estado propios. Pico Blanco conserva la categoría Curso y sus 16 completadas y una cancelada. No crea otros registros de participación, acreditaciones, horas ni informes, ni envía comunicaciones.

Agrupar no convierte automáticamente estos documentos en salidas operativas con cupos, enlaces del 70 o formularios de informe. La gestión histórica individual existente permanece; los metadatos del grupo se conservan como recibo de la decisión aprobada. Cualquier habilitación operativa adicional requiere los datos y reglas correspondientes.

## Seguridad y equivalencia

Aplicación atómica con autorización recargada desde SQL, confirmación de la huella exacta, bloqueo de ejecución y fuentes, revalidación de revisiones/versiones/personas/fechas/estados/categoría/lugares y catálogo. Una fuente no puede pertenecer a dos grupos. El recibo permite recuperar el resultado sin repetir escrituras. Los originales y los recibos son inmutables; auditoría y vínculos se confirman juntos.

Prueba reproducible con datos ficticios y PostgreSQL local desechable:

```zsh
source scripts/local-env.zsh
node tests/registry-import/run-local.mjs historical-activity-groups coordination-records historical-completed-regularization
```

15 controles nuevos: autorización, confirmación, versión obsoleta, rollback por fallo de auditoría, concurrencia, reintento, conservación de originales/tablas públicas, fechas distintas, mismos conteos e identidades en Trayectoria, listas normales y acceso por convocatoria madre. Regresiones: 18 controles de listados y 13 de regularización previa. La comparación de Trayectoria admite exclusivamente el nuevo enlace de regreso a la actividad; conserva el resto del resultado completo.

TypeScript y lint aprobados con Node 26.13.1. Compilación protegida Next/Webpack y comprobaciones HTTP sin base de aplicación ni proveedores aprobadas. Fixtures de ejecución retirados. La prueba de contrato admite un miembro cancelado en un curso; la conservación de la cancelación real se verifica además mediante huellas y lectura tras aplicar.

## Ejecución y controles pendientes

El recibo privado se guarda en `.local-postgres/apply-approved-groups/`; incluye plan, respaldo completo, SHA-256, huellas por tabla y comprobación posterior. Los datos personales y el respaldo no se publican.

El respaldo se comprueba con el índice de `pg_restore`; esto no equivale a una restauración ejecutada. La matriz visual completa, lectores hablados, dispositivos físicos, infraestructura y retención institucional permanecen independientes. No se atribuye una verificación CUA a las pruebas SQL ni a la compilación.

## Resultado confirmado en producción

Recibo del 2 de enero de 2027: 82 grupos, 263 miembros y 263 fuentes únicas, con 47 pendientes. Respaldo previo de 6 639 049 bytes; estructura comprobada, sin ensayo nuevo de restauración. Migración 0029 aplicada; 79 tablas protegidas conservan exactamente sus huellas. Los conteos de reconocimiento histórico no cambiaron; no se reimportaron datos, enviaron mensajes ni generaron informes.

Las consultas normales devuelven 265 salidas/actividades, 258 convocatorias madre, 878 inscripciones y los mismos 139 informes. Antes eran 183/176/615/139; el aumento de filas visibles corresponde a los vínculos aprobados, no a copias de inscripciones. Pendientes de inscripción: 310 → 47. Pico Blanco: 17 miembros, 16 completadas y una cancelada por voluntariado.

[Recibo sin datos personales](agrupaciones-historicas-aprobadas.json). Estos resultados son comprobaciones SQL del servidor con autorización recargada; la publicación y cualquier comprobación de navegador se consignan separadamente.
