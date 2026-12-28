# Plan final de producción: Lugares, historia principal y reserva

**Actualización posterior (28/12/2026): ejecución autorizada completada.** Ver [resultado real, respaldo/restauración y cotejo](ejecucion-produccion-historia.md). El resto de este documento conserva la previsualización y el procedimiento previos; sus pendientes operativos quedaron resueltos en esa ejecución, salvo los límites explícitos del informe de cierre.

## Resultado de la previsualización real

Instantánea final: **2026-12-28T06:15:18.176Z**, PostgreSQL 18.7. Consulta con TLS `verify-full`, `default_transaction_read_only=on` y transacción **REPEATABLE READ READ ONLY** comprobados. La conexión fue cerrada. **No se aplicaron migraciones ni se escribieron datos en producción.**

| Concepto | Actual / resultado | Acción propuesta |
| --- | ---: | --- |
| Catálogo de Lugares | 0 fichas | Crear 93 fichas activas con sus padres y tipos confirmados. |
| Inscripciones principales | 531 / 145 identificaciones únicas | 531 coincidencias únicas con personas existentes; ninguna persona por crear. |
| Inscripciones de reserva | 398 / 131 identificaciones únicas | 398 coincidencias únicas; conservar documentos sin inventar salidas. |
| Personas distintas del conjunto completo | 169 | Reutilizar UUID actuales; no editar fichas ni pólizas. |
| Documentos principales | 3079 | 135 convocatorias, 142 salidas, 531 inscripciones, 139 informes, 2132 revisiones en **asvo_history**. |
| Documentos de reserva | 1296 | 398 inscripciones y 898 revisiones documentales. |
| Historia completa | 4375 documentos | Conservar raw, referencias, desconocidos y ámbitos. |
| Correspondencias de lugares | 1345 | Conservar evidencia y enlazar UUID/versiones después de crear fichas. |
| Asignaciones de lugar desconocidas | 32 | Cero destinos imputados. |
| Coincidencias de personas faltantes/ambiguas | 0 / 0 | Sin conflictos de identidad detectados. |
| Migraciones aplicadas | 0001–0009 | Checksums coinciden con los archivos actuales. |
| Migraciones pendientes | 0010–0014 | Aplicación explícita, posterior a respaldo y autorización. |

Producción mantiene 201 personas, 199 pólizas y **0 convocatorias operativas, 0 salidas, 0 inscripciones, 0 informes y 0 mensajes de outbox**. Esos datos no se sustituyen por el archivo histórico. La historia archivística **no aparece automáticamente como convocatorias operativas ni acredita asistencia**; la integración de lectura del archivo sigue siendo una funcionalidad separada.

No existen tablas/marcas `asvo_history` todavía. Las marcas legadas del importador operativo anterior se conservan y no se usan como prueba de que esta historia archivística ya esté aplicada. No hay conflictos de datos identificados en esta previsualización. Sí hay requisitos operativos pendientes antes de escribir.

## Ejecutor preparado

- `scripts/preview-production-history.mjs`: consulta final de solo lectura; no importa migradores o escritores.
- `scripts/prepare-production-history.mjs`: genera plan, CSV de coincidencias, lugares/documentos propuestos, borrador de aprobación y plantilla de recibo, **sin DB**.
- `scripts/run-production-history.mjs`: ejecución manual por fase; no se invoca al compilar, iniciar Next.js o migrar automáticamente.
- `scripts/backup-production-history.mjs`: herramienta manual de respaldo, **preparada pero no ejecutada**. Requiere aprobación, carpeta privada y destino exacto; fuerza `pg_dump` a solo lectura y comprueba que el dump sea legible.
- `lib/historical-production-permit.ts`: mantiene el rechazo remoto por defecto. Solo el ejecutor instala temporalmente un permiso asociado a esa conexión, actor, destino, contenido y vencimiento; se retira incluso ante error. Ninguna variable de entorno desactiva globalmente el guard local.

El ejecutor exige:

1. Aprobación explícita, habilitación y actor con rol General vigente en PostgreSQL; ventana máxima de 24 horas.
2. Host, puerto, base, esquema, usuario PostgreSQL y versión exactos de la instantánea; TLS con verificación completa.
3. Huellas exactas de los tres artefactos de revisión, del plan y de **todos los archivos de ejecución** de lib/scripts/migrations y package/lockfile.
4. Respaldo privado con SHA verificada, formato legible por `pg_restore` y recibo de prueba de recuperación vinculado a la aprobación. El recibo es una **atestación del operador sobre una restauración efectivamente realizada**, no una certificación automática por marcar un booleano. El backup generado comienza con `restoreTestRecorded=false`.
5. Historial de migraciones compatible. Antes del esquema, los conteos operativos deben coincidir con la línea base aprobada; antes de importar, el padrón seleccionado debe conservar sus UUID e identificaciones.
6. Revisión y confirmación específica de cada fase. Un cambio de código, fuente, actor, versión o catálogo detiene el avance y exige nueva revisión. Los controles de permiso y vencimiento se repiten dentro de las escrituras.

Node requerido: **26.13.1**. El arranque standalone usa `--conditions=react-server` y el marcador server-only que Next incluye; no se altera la protección del código de aplicación en navegador. Se probó que los artefactos reales pueden validarse con ese runtime **sin SQL**.

## Un único procedimiento de publicación y ejecución

### 1. Aprobar el plan y fijar responsable

Seleccionar qué identidad de **Coordinación general** constará como actor. La consulta encontró tres identidades habilitadas; sus identificadores están únicamente en `actores-generales.json` privado. No se crearán ni cambiarán permisos.

El borrador actual tiene `approved=false`, `executionEnabled=false`, actor y vencimiento sin completar: **no permite ejecutar**. La autorización futura debe cubrir publicación del código, respaldo y restauración de ensayo, migraciones 0010–0014 y ejecución de las fases del lote exacto. Las decisiones de nombres, jerarquía, tipos y activos ya están confirmadas y no se vuelven a pedir.

### 2. Publicar el código probado, sin ejecutar cargas

Revisar/confirmar el commit del código, pruebas, migraciones y documentación preparados. Excluir `.env*`, `.local-postgres`, instantáneas, CSV con identificaciones, respaldos y archivos fuente del lote. Publicar/desplegar únicamente después de autorización; no activar workflows ni modificar proveedores por este procedimiento.

El despliegue no ejecuta el importador ni las migraciones. Registrar el commit publicado y comprobar que sus archivos coincidan con las huellas del plan aprobado. Si el contenido cambia, regenerar y aprobar el plan antes del respaldo/ejecución; no actualizar huellas silenciosamente.

### 3. Respaldo completo y recuperación comprobada

Después de fijar actor/código/ventana y aprobar el archivo, crear una carpeta privada 0700 fuera de Git y ejecutar el respaldo manual. Ejemplo **para la futura ejecución autorizada**, no realizado ahora:

```sh
source scripts/local-env.zsh
node --env-file=.env.production.local scripts/backup-production-history.mjs \
  --approval RUTA_PRIVADA/approval.approved.json \
  --output RUTA_PRIVADA_0700/asvo-before-history.dump
```

Se usa un cliente de respaldo con TLS explícitamente fijado en la aprobación (en esta Mac, `pg_dump` 19.0 de Homebrew; el runtime local 18.7 no tiene SSL), en formato custom de toda la base, sin contraseña en argumentos o registros; el archivo queda 0600. Conserva el dump original con propietarios/ACL; para la **prueba de restauración aislada** usar `pg_restore --no-owner --no-privileges --single-transaction` contra un destino nuevo, autorizado y sin aplicación/workers conectados. No restaurar sobre producción para probarlo. La restauración de un respaldo real contiene datos reales y deberá ejecutarse únicamente en el entorno privado aprobado para esa prueba; **no se hizo en esta tarea**.

Verificar esquema, conteos y muestras de relaciones en el destino restaurado, y registrar responsable, fecha, huella del dump y resultado. Solo entonces completar el recibo de recuperación a partir de los metadatos generados. No fingir una recuperación por el solo hecho de que `pg_restore --list` funcione.

Mantener respaldo y recibo privados; no subirlos al repositorio ni a un servicio externo no autorizado. No borrar automáticamente el respaldo: su eliminación requiere una decisión posterior. Las fotos originales de SharePoint quedan fuera de esta operación; el respaldo de PostgreSQL conserva referencias, no descarga ni elimina archivos externos.

### 4. Aplicar esquema y ejecutar por fases confirmadas

Orden: **schema → places → principal → reserva → links → completed**.

Para cada fase, primero inspeccionar y después confirmar la huella devuelta. Plantilla futura:

```sh
node --conditions=react-server --env-file=.env.production.local \
  scripts/run-production-history.mjs \
  --approval RUTA_PRIVADA/approval.approved.json \
  --review .local-postgres/reviews/full-lot-confirmed-catalogue-01 \
  --backup-receipt RUTA_PRIVADA/backup.receipt.json \
  --phase schema \
  --confirm-review inspect \
  --result RUTA_PRIVADA/schema-review.json
```

Repetir con la **huella exacta de revisión** en lugar de `inspect`, y un archivo de resultado nuevo. Después inspeccionar/confirmar la siguiente fase. El ejecutor no salta directamente del despliegue a la importación. La fase schema usa el migrador numerado existente con sus locks/checksums/transacciones; no ejecuta importador DEMO ni correo.

Migraciones propuestas:

- 0010: archivo histórico principal.
- 0011: vínculos de múltiples lugares.
- 0012: reserva documental.
- 0013: lote duradero de creación de Lugares.
- 0014: integración principal/reserva y vínculos de cierre.

La fase principal guarda 3079 documentos en una transacción; puede tardar por las consultas/latencia. Ejecutar desde CLI persistente, **no desde una petición HTTP de Vercel**. No se promete una duración a partir del ensayo local. Usar una ventana sin cambios concurrentes al catálogo/importación. Ningún worker de correo es invocado por el ejecutor.

La creación de Lugares y las fases anteriores confirmadas son duraderas. Una respuesta fallida no demuestra que no hubo commit: inspeccionar progreso y reanudar el mismo lote; **no borrar ledger, cambiar namespace o crear otro plan para forzar el reintento**.

### 5. Validación posterior y cierre

Comprobar los 93 lugares, padres, tipos/activos, alias/nombres conservados y UUID/versiones duraderos; los 4375 documentos, sus ámbitos y relaciones; 1345 correspondencias; desconocidos intactos y ausencia de duplicados. Verificar que personas/pólizas, tablas operativas y cola mantienen sus conteos/valores esperados. No usar la equivalencia histórica de «completada» para acreditar asistencia operativa.

Si falla una fase, conservar lo confirmado y revisar/reanudar por los registros duraderos. Si se decide deshacer la operación completa, detener ejecución y preparar restauración del respaldo hacia un destino controlado y un cambio de conexión aprobado. **No hay reversión automática destructiva** ni se propone borrar archivo/ledger en producción. Revertir el código de aplicación por sí solo no deshace datos o migraciones.

## Artefactos privados finales

Carpeta canónica: `.local-postgres/reviews/production-history-final-plan-04/` (0700, archivos 0600):

- `plan-produccion.json`: conteos, migraciones, requisitos y ausencia de conflictos de datos.
- `approval.draft.json`: destino/huellas fijados, aprobación deshabilitada.
- `backup-receipt.template.json`: sin respaldo ni restauración acreditados.
- `actores-generales.json`: las tres identidades candidatas, sin seleccionarlas arbitrariamente.
- `personas-coincidencias.csv`: 929 coincidencias exactas con UUID existentes.
- `lugares-plan.csv`: 93 propuestas, UUID/versión de destino vacíos, sin inventarlos.
- `documentos-plan.csv`: 4375 propuestas de conservación documental.
- `source-verification.json`: 106 archivos de paquete íntegros, evidencia externa intacta, entradas reales aceptadas por el validador compartido, cero campos/relaciones principales no resueltos, huellas del código actuales y rechazo del borrador sin credenciales.

Instantánea de solo lectura: `.local-postgres/reviews/production-history-preview-02/snapshot.json`. Contiene identificadores privados; no se copia al repositorio.

## Verificación realizada y límites

- **Producción real:** únicamente SELECT en transacciones de solo lectura; cero migraciones, importaciones, respaldos ejecutados o cambios de configuración.
- **Fixtures/SQL local:** 29 controles E2E con permiso de producción simulado y conexión física exclusivamente al clúster desechable; 29 del modo local ordinario; regresiones de 116 controles de catálogo y 111 de archivo. Clústeres retirados.
- **Contratos de seguridad:** aprobación falsa/incompleta/vencida, destino/actor/contenido incorrectos, recibo de respaldo inválido y permiso revocado al terminar rechazados. Sin permiso scoped, el destino remoto continúa rechazado antes de SQL.
- **Automatizadas:** 201 unitarias, 17 CLI/contratos de revisión, nueve CI locales, tipos/lint/formato/contratos y build protegido correctos.
- **Entradas reales:** cotejo y validación offline, sin probar escrituras con el lote real.
- **No realizado:** restauración de un respaldo real, publicación, ejecución de las migraciones pendientes o escritura remota. El ensayo de identidad remota simulada no se presenta como escritura real a Neon. No hay nueva UI/CUA ni prueba con lector hablado.

La única selección pendiente del usuario para completar la aprobación operativa es **el actor general y la ventana de ejecución**, además de autorizar expresamente los pasos anteriores. No hay identidades o lugares pendientes de conciliación en el plan actual. [Verificación resumida](verificacion-preparacion-produccion-historia.json).

## Ajuste de herramienta al ejecutar el plan autorizado

El primer respaldo fue rechazado antes de crear un dump válido: el cliente 18.7 del runtime de pruebas fue compilado sin SSL. Se fijó expresamente el cliente Homebrew 19.0 con TLS para respaldo/lectura del dump, sin modificar el servidor PostgreSQL 18.7. La restauración hacia un clúster privado 18.7 debe comprobarse antes de migrar; no se rebaja SSL ni se usa una conexión insegura.
