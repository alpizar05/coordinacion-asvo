# Persistencia archivística de reserva — cierre local

Implementada y verificada **solo con fixtures ficticios y PostgreSQL 18.7 desechable**. No se leyó ni importó el lote real durante esta etapa, no se cargaron entornos reales ni se modificó ninguna base persistente/remota. Sin Graph, correo, imágenes, publicación o workflows.

## Contrato y servicio

Se reutiliza [historical-archive.ts](../lib/historical-archive.ts), su guard estricto de destino local, las políticas `history.local.review/apply` y el resultado FormResult. No se añaden endpoints, Server Actions, CLI de aplicación, permisos efectivos nuevos ni otro cliente de base. El escritor principal permanece compatible; el contrato completo no se entrega al escritor principal fingiendo que la reserva es principal.

- `projectReserve(unknown)` es una frontera runtime pura con salida tipada: reconoce `asvo-all-history-review-v1`, valida ámbitos, identidades, campos/raw del contrato CSV, fechas, referencias de revisiones y asignaciones, y produce documentos versionados. No confía en normalizaciones almacenadas en el payload: las recalcula con `historicalField`. Rechaza duplicados, identidades alteradas, ámbitos inconsistentes, asignaciones ajenas, targets con UUID aprobado, campos extra de asignación y hallazgos irresueltos. Un antecedente expresamente excluido sigue siendo evidencia, no se convierte en documento nuevo.
- `reviewLocalReserveArchive` comprueba destino/usuario, relee grants y consulta correspondencias exactas de identificación. No escribe. Devuelve hash de revisión, identidad de lote, versión esperada del namespace, resumen y matches. Persona inexistente permanece `sin_correspondencia`, sin crear ficha; una identidad ambigua bloquea.
- `applyLocalReserveArchive` exige confirmación explícita, revisión y versión vigentes; revalida contrato y permisos antes de cualquier replay. Bloquea el namespace compartido con el archivo principal y relee matches, tomando locks compartidos de personas existentes. Guarda todo en una transacción o devuelve error general sin falso éxito. Repetir la autorización confirmada o una nueva revisión del mismo contenido no duplica lote, documentos o eventos.

El guard mantiene loopback, nombre aleatorio `asvo_integration_test_…`, versión 180007, schema public y data_directory del clúster temporal del runner. No tiene bypass ni se amplía a bases persistentes. Los permisos se releen de PostgreSQL; grants declarados por el consumidor no conceden acceso. Revocación impide incluso repetir una autorización anterior.

## Migración 0012

[0012_historical_reserve_documents.sql](../migrations/0012_historical_reserve_documents.sql) es aditiva. No modifica checksums 0001–0011 ni relaja el requisito de salida del archivo principal. Crea seis tablas bajo `asvo_history`:

| Tabla | Función |
| --- | --- |
| reserve_batches | Contenido/paquete/input y revisión confirmada, namespace/versión, actor y fecha técnica. |
| reserve_members | Pertenencia **reserva** del documento/revisión al lote, con FKs de namespace y entidad. |
| reserve_inscripciones | Identificación textual, fechas/estado/recepción nullable, referencia de salida original nullable **sin FK a salida**, match de persona opcional y asignación documental completa. |
| reserve_revisiones | Estado, campo y vínculo a la inscripción reservada del mismo lote; fuente/decisión/autores originales conservados en raw. |
| reserve_events | Un evento técnico `stored-local-reserve` por lote confirmado; no es participación ni notificación. |
| document_scopes | Registro único e inmutable del ámbito de cada identidad; impide promociones/reclasificaciones implícitas entre principal y reserva. Inicializa las marcas principales existentes sin cambiar sus filas. |

Se reutilizan `records` y `revisions` para identidades de origen y versiones inmutables. Cambiar documento crea otra revisión y preserva la anterior; cambiar evidencia/asignación puede generar otro lote sin inventar otra identidad. Los snapshots de asignación conservan literales, otro, procedencia, decisiones y varios targets candidatos. **No** crean/vinculan automáticamente fichas maestras de Lugares: los UUID siguen null.

Los datos relacionales se comparan con raw mediante triggers: identidad, fechas, estado, recepción, referencia original de salida, evidencia de asignación, match exacto de persona y sujeto/campo/estado de revisión. FKs y unicidad mantienen la integridad. La completitud diferida exige miembros/proyecciones/evento y sus conteos al terminar la transacción; también se comprueba al insertar filas, evitando añadir miembros incompletos a un lote cerrado. UPDATE/DELETE de documentos, versiones, lotes/eventos o marcas de ámbito están prohibidos.

La migración y la aplicación usan transacciones; no hay operaciones PostgreSQL no transaccionales nuevas. No se prometen down automáticos ni eliminación/retención. La recuperación operativa real exige una política y respaldo antes de cualquier habilitación futura.

## Invariantes conservadas

- Inscripción reservada sin salida → referencia nula, sin salida artificial, padre por proximidad o promoción operativa.
- Estado/recepción desconocidos → null; el original queda completo, incluidas equivalencias históricas y estados no normalizados.
- Documento sin persona actual → identidad original conservada con match pendiente, sin alta de voluntariado, póliza o permisos.
- Revisión reservada → inscripción documental de su lote, sin convertir una revisión cerrada de reserva en relación de salida resuelta.
- Principal y reserva pueden persistirse separadamente en el mismo namespace, serializando versiones; esta etapa no implementa una aplicación atómica conjunta de todo el lote real.
- Ninguna escritura en public: no salidas, solicitudes, inscripciones, informes, auditoría operativa, cola, tokens, comunicaciones, personas, pólizas o catálogo. La auditoría nueva es el evento archivístico con actor y momento técnico; raw conserva autores/fechas históricas sin fabricarlos.
- Sin asistencia acreditada ni finalización de informes por guardar documentos.

## Verificación ejecutada

Node 26.13.1 / npm 11.7.0 mediante `scripts/local-env.zsh` y PostgreSQL 18.7 temporal.

- **187 unitarias** correctas: incluye cuatro nuevas de proyección de reserva, desconocidos, identidad estable/nueva revisión, fechas inválidas, ámbito y referencias alteradas, campos inesperados de asignación.
- **111 controles SQL** en `historical-archive`: regresión del archivo principal y nuevo commit de reserva; revisión sin escritura, autorización/rol/revocación, rechazo remoto antes de SQL, raw/unknowns, match exacto/ausente sin crear personas, cuatro destinos documentales, mismo lote repetido/nueva revisión, dos guardados simultáneos, contenido obsoleto, rollback/reintento y snapshots completos de tablas públicas iguales antes/después.
- SQL directo rechaza cambios de proyección, recepción fabricada, match de otra persona, asignación en ámbito ajeno, sujeto incorrecto, falta de revisión/evento y cambios principal↔reserva. Inmutabilidad comprobada.
- Suite de migraciones: base vacía/repetición, adopción compatible/incompatible, checksum, fallo intermedio y concurrencia; 0012 sobre archivo previo ficticio conserva raw/miembros/ámbito y rellena el registro de ámbito principal. Filas/snapshots operativos previos intactos.
- Regresiones SQL de **autorización** y **transiciones** correctas, incluyendo permisos, enlaces, cupos/espera/FIFO, auditoría/outbox y borrador/finalizado, con proveedores bloqueados.
- **13 pruebas de archivos/CLI**, **9 pruebas locales de CI**, tipos, lint, formato y contratos correctos. No se activó CI remota. No se midió cobertura nueva; proyector incluido en el denominador unitario.
- **Build aislado de producción** correcto, comprobaciones HTTP/compilador server-only y sin DB de aplicación/proveedores. Copia temporal retirada.

Evidencia privada: `.local-postgres/reviews/reserve-archive-final-integration.log`, `reserve-archive-unit.log`, `reserve-archive-cli.log`, `reserve-archive-ci.log`, `reserve-archive-contracts.log` y `reserve-archive-build.log`. [Resumen verificable](verificacion-persistencia-reserva-local.json). Clústeres/bases y fixtures de ejecución retirados por los runners; se conservan fixtures sintéticos reproducibles y evidencia.

No hubo CUA: no hay UI nueva. No se probó persistencia del paquete real ni rendimiento a escala de toda la reserva; los controles SQL usan fixtures pequeños. No se extrapola a accesibilidad, lectores hablados, dispositivos físicos, otros motores o infraestructura.

## Repetir localmente

```zsh
source scripts/local-env.zsh
npm run test:unit
npm run test:historical:review
node tests/registry-import/run-local.mjs historical-archive schema-migrations authorization workflow-transitions
npm run check
npm run lint
npm run format:check
npm run test:contracts
npm run test:ci
npm run test:security:build
```

`historical-archive` sigue marcado localOnly y fuera de la integración CI predeterminada. El runner crea destinos ficticios aleatorios, bloquea servicios y los retira. No ejecutar db:migrate en una base real/persistente para repetir estas pruebas.

## Pendientes para cualquier aplicación futura

- No existe adaptador de aplicación real ni permiso institucional nuevo: mantener guard local y autorizar diseño/despliegue/migraciones por separado.
- Revisar un nuevo snapshot autorizado de destino, fichas y correspondencias, evidencia original faltante y plan final. No se procesaron las 929 inscripciones reales aquí.
- Verificar escala con fixtures mayores, recuperación/backups, privilegios y retención antes de habilitar producción.
- Si se quisiera cambiar una identidad entre ámbitos, diseñar un procedimiento explícito auditable; esta implementación lo rechaza.
