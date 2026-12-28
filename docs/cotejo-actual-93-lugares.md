# Cotejo actual de los 93 lugares confirmados

Consulta explícitamente autorizada de `public.places`, con transacción PostgreSQL `REPEATABLE READ READ ONLY` y `default_transaction_read_only=on`. Se consultaron únicamente las fichas de lugares y sus campos mínimos de identidad/tipo/estado/padre/versión/alias; no se leyeron fichas personales ni se ejecutaron migraciones o escrituras. No se registraron credenciales.

Instantánea UTC: **2026-12-28T05:18:21.379Z**.

| Resultado | Cantidad |
| --- | ---: |
| Fichas actuales en public.places | 0 |
| Candidatos confirmados cotejados | 93 |
| Coincidencias exactas | 0 |
| Coincidencias ambiguas | 0 |
| Conflictos de nombre, padre, tipo, estado o versión con fichas existentes | 0: no hay fichas para comparar |
| Candidatos sin ficha actual | 93 |
| UUID/versiones actuales disponibles para vincular | 0 |

No se asignaron UUID nuevos ni se promovieron los candidatos a altas aprobadas. Los UUID de candidato son referencias de propuesta, no UUID de destino. Las versiones de destino son desconocidas/no aplicables por ausencia de fila; no se propone versión cero.

## Pendientes reales

1. Preparar y verificar el plan de creación de las 93 fichas y sus relaciones padre/hijo, con identidad estable e idempotencia, usando una base local desechable. Clasificaciones y estados ya están confirmados: no requieren otra conciliación.
2. Verificar cómo se persistirán las correspondencias con la historia y la reserva, sin inventar salidas, fechas o asistencia. Mantener los 32 lugares no especificados como desconocidos.
3. Antes de una eventual escritura real: nueva lectura/versionado del destino para detectar fichas creadas después de esta instantánea, plan concreto, respaldo/recuperación y autorización explícita. Esta consulta no autoriza crear fichas ni importar historia.

No hay conflictos de identidad detectados en el catálogo actual vacío. Esto no comprueba ausencia de menciones textuales en otras tablas o documentos; se cotejó el catálogo maestro de Lugares, no se sustituyeron sus fichas por textos históricos.

## Evidencia privada

`.local-postgres/reviews/places-current-confirmed-01/`: `snapshot.json`, `comparison.json` y `comparison.csv` con los 93 candidatos y UUID/versiones vacíos. Carpeta 0700, artefactos 0600. La primera conexión fue impedida por la red restringida; la consulta autorizada posterior terminó correctamente con modo de solo lectura comprobado.

Sin modificaciones de datos, importación, publicación o despliegue. Sin pruebas de persistencia nuevas: el resultado procede de SELECT reales y cotejo local de archivos.
