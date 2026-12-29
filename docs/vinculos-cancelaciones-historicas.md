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
- TypeScript, lint, fronteras server-only y compilación aislada de producción correctos.

Comando: `source scripts/local-env.zsh` y `node tests/registry-import/run-local.mjs cancelled-associations historical-reading historical-completion`.

## Ejecución productiva

Ejecutada y verificada el 29/12/2026 a las 03:20 UTC (28/12 en Costa Rica). Despliegue Vercel confirmado para `f08bc4be8e8e27e8c4b39cc78c6f67bb02129d4c`. Respaldo privado previo; migración 0017 con checksum `a45a3f66d65b5a674976d7b83e128d8969578adbebc0b9714542e74dcfd4e242`. La primera aplicación de datos se detuvo antes de escribir porque venció la ventana del respaldo; se renovó el respaldo y se ejecutó el mismo plan inmediatamente después, sin repetir la migración.

Resultado confirmado de la transacción: **7 vínculos nuevos, 0 reintentos**. Plan `be7d82a8dff7d88a0ef654eadc3bddcd4f12cfd87bb9eed7344e5c463b8ffa45`.

- Cuatro documentos de Los Quetzales, uno de Cahuita y dos de Isla San José.
- 56 cancelaciones conservadas; 7 vinculadas y 49 sin vínculo.
- Huellas de 70 tablas protegidas intactas después de la aplicación (todas las tablas anteriores salvo auditoría; la nueva tabla contiene los siete vínculos).
- Cero nuevas inscripciones operativas, salidas, informes, asistencia o mensajes. Los 11 vínculos de confirmadas y las 327 participaciones históricas completadas se conservan.
- Consultas de lectura productivas confirmaron ambos tipos de destino y las cantidades. CUA en Chrome autenticado comprobó las secciones de Cahuita e Isla San José con 1 y 2 documentos respectivamente, ambas conservando 2/2 cupos, y el enlace de regreso desde una inscripción cancelada. La comprobación DOM no equivale a una matriz visual completa.

Respaldo renovado: 6.537.350 bytes, SHA256 `a5144eed55e3d15e12e3f1668dda120c4fd99f777072d6fe62d9174f7ef4b005`. Validación estructural mediante `pg_restore --list`; no se afirma una prueba de restauración en esta etapa. Respaldo, plan detallado y recibos privados fuera de Git en `.local-postgres/cancelled-seven*`; no contienen credenciales en los informes públicos.

## Límites

No implementa una interfaz general para asociar otras cancelaciones ni amplía permisos de lectura del archivo. La revisión visual y de lectores hablados no se deduce de las pruebas SQL; debe registrarse por separado.
