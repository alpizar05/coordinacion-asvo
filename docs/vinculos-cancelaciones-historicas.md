# Vínculos de cancelaciones históricas

## Alcance autorizado

Asociar únicamente las siete coincidencias exactas revisadas: cuatro a Los Quetzales (23–24/05/2026), una a Cahuita (26–27/12/2026) y dos a Isla San José (28/12/2026–03/01/2027). Las otras 49 cancelaciones quedan sin vincular. No se reabre la conciliación ni se infieren destinos para ellas.

## Implementación

La migración aditiva `0017_cancelled_historical_associations` registra asociaciones inmutables con revisión y versión de origen, destino histórico o operativo, estado cancelado, actor, motivo y huella del plan. No modifica tablas fuente ni crea copias de inscripciones operativas. Conserva auditoría en la misma transacción.

`lib/cancelled-historical-associations.ts` revalida Coordinación general contra la base, revisión y versión, cancelación, igualdad del periodo y conjunto exacto de lugares canónicos. Serializa la aplicación y bloquea recursos; un plan idéntico se reconoce como reintento sin duplicar vínculos o auditoría. Los conflictos abortan toda la transacción.

La proyección de gestión muestra el vínculo en inscripciones y Trayectoria. Los Quetzales incorpora los cuatro documentos en sus relaciones consultables; Cahuita e Isla San José muestran una sección separada de cancelaciones históricas. No se añaden a cupos, transporte, asistencia ni inscripciones activas. La proyección original sigue intacta.

## Verificación local

Node 26.13.1, PostgreSQL 18.7 desechable, fixtures ficticios:

- 19 controles de asociaciones: permisos frescos, aprobación, versiones, fechas exactas, rollback completo, concurrencia, reintento, auditoría única, destino histórico/operativo, Trayectoria y conservación de huellas de todas las tablas salvo auditoría y tabla nueva.
- 43 controles de lectura histórica.
- 20 controles de participaciones históricas completadas.
- TypeScript, lint y fronteras server-only correctos.

Comando: `source scripts/local-env.zsh` y `node tests/registry-import/run-local.mjs cancelled-associations historical-reading historical-completion`.

## Ejecución productiva

Pendiente de registrar el resultado confirmado. Respaldo privado previo, migración limitada a 0017 y aplicación atómica de siete asociaciones. Sin importaciones, nuevos informes, asistencia, envío ni procesamiento de correo. Se cotejan huellas de tablas originales y los otros 49 casos. El respaldo se valida estructuralmente; no se afirma una prueba de restauración en esta etapa.

## Límites

No implementa una interfaz general para asociar otras cancelaciones ni amplía permisos de lectura del archivo. La revisión visual y de lectores hablados no se deduce de las pruebas SQL; debe registrarse por separado.
