# Integración local de Lugares con historia principal y reserva

## Alcance verificado

Integración implementada únicamente sobre el guard local del aplicador y los escritores archivísticos existentes. Se usaron **93 lugares ficticios, 99 documentos principales y cuatro documentos de reserva**, con **95 correspondencias y 100 vínculos a lugares**. No se leyó ni aplicó el lote real en esta etapa, no se conectó a beta y no se publicaron cambios.

Se conservan los contratos de `createPlace`, el aplicador duradero y `review/applyLocalArchive` / `review/applyLocalReserveArchive`. No se ejecuta importación como efecto implícito de crear lugares. No se crean salidas operativas, se acredita asistencia, se finalizan informes o se encolan mensajes.

## Flujo por fases explícitas

`lib/local-history-catalogue-pipeline.ts` expone:

- `reviewLocalHistoryCatalogue`: valida que representación principal, historia completa y anexo pertenezcan al mismo paquete/namespace, que los raw principales coincidan, que la reserva sea válida y que todas las correspondencias tengan un documento de origen. Devuelve fase y huella de revisión.
- `applyLocalHistoryCatalogue`: requiere confirmación de esa fase vigente. El resultado `saved=true, completed=false` confirma solo progreso de fase, **no importación completa**. La siguiente fase exige otra revisión y confirmación.

| Fase | Comportamiento |
| --- | --- |
| places | Invoca el aplicador local duradero; admite trabajo acotado y reanudación. No guarda historia antes de completar Lugares. |
| principal | Deriva selecciones exclusivamente del ledger confirmado y llama al escritor principal con su revisión/versionado. |
| reserva | Llama al escritor de reserva sobre los documentos originales, sin resolver salidas ni convertir desconocidos en fechas/estados/lugares. |
| links | Confirma vínculos documentales completos de ambos ámbitos, revalida catálogo/versiones y guarda snapshots; cierra la ejecución atómicamente. |
| completed | Revisión y replay idempotentes, sin duplicar fases o eventos. |

La persona debe seguir siendo Coordinación general con los permisos existentes de Lugares y archivo local. Los permisos se releen al revisar y escribir. No se añade un permiso institucional de importación real ni una pantalla o endpoint nuevo.

## Persistencia y recuperación

Migración aditiva **0014_local_history_catalogue_pipeline**, aplicada únicamente en bases desechables:

- `asvo_history.catalogue_history_runs`: identidad por contenido/namespace, lotes principal/reserva confirmados, actor y finalización.
- `catalogue_history_documents`: cada correspondencia original enlazada al miembro de su lote y ámbito mediante FK. Conserva el documento de correspondencia del ledger, incluidos originales y desconocidos.
- `catalogue_history_place_links`: referencias de candidatos, UUID/versiones y snapshot de jerarquía por destino. Cero filas para un documento sin destino; varios destinos permanecen en la misma correspondencia.
- `catalogue_history_events`: una confirmación de principal, reserva y cierre por ejecución, sin duplicación.

La migración impone inmutabilidad de identidad/entradas, correspondencia exacta con el ledger, pertenencia de namespace/lote/ámbito, versión y forma del snapshot. Un trigger diferido impide completar la ejecución sin todos los documentos, vínculos y evento de cierre esperados.

**No hay una única transacción para las cuatro fases.** Cada escritor conserva sus límites y revalidaciones. Si se confirma el archivo principal y falla su checkpoint de fase, el estado se presenta como no confirmado; al revisar de nuevo, el escritor existente reconoce el lote persistido y permite recuperar el checkpoint sin duplicar documentos. Un fallo de reserva no revierte el archivo principal ya confirmado. Un fallo al crear vínculos revierte íntegramente la finalización, dejando las fases anteriores recuperables.

La revisión del catálogo protege el contenido contra modificaciones entre fases. La finalización vuelve a comprobarlo bajo locks y valida versiones; no sobrescribe fichas modificadas. Las nuevas entradas reales, otra versión del lote o un catálogo preexistente siguen siendo conflictos que requieren plan revisado; no se fusiona por similitud ni se desactiva el guard local.

## Historia principal y reserva: diferencias conservadas

Los vínculos de campos de convocatoria/salida/informe siguen entrando también en `asvo_history.place_matches` mediante el servicio principal existente. La nueva tabla de vínculos de pipeline da cobertura completa además a las asignaciones originales de inscripción y a documentos de reserva. Son índices del **mismo origen**, no participaciones adicionales: cualquier lector futuro debe evitar sumar ambas representaciones.

Los dos registros de reserva del fixture tienen `source_outing_ref=null`. Uno conserva una asignación con cuatro destinos y el otro no tiene evidencia de lugar y conserva cero destinos. Ninguno recibe una salida inventada o se convierte en inscripción operativa. Sus revisiones y raw permanecen inmutables. Las vinculaciones a personas en reserva siguen siendo opcionales y exactas; no se crean personas.

El módulo no interpreta el lugar de un informe como formulario original. Las procedencias y destinos se toman de las correspondencias ya revisadas; no se extraen hospedajes ni otros lugares de narraciones.

## Pruebas y evidencia

**29 controles end-to-end**, además de aserciones sobre conteos y tablas:

- Revisión sin escrituras, confirmación requerida y permisos revocados después de revisar.
- Creación de diez lugares, reanudación hasta 93 y separación explícita de la fase histórica.
- Commit principal confirmado seguido de fallo de checkpoint: recuperación sin duplicación del lote.
- Fallo durante reserva: rollback de reserva y conservación de principal; reintento correcto.
- Destinos múltiples y desconocidos de reserva, sin salidas inventadas.
- Versión de lugar cambiada: finalización rechazada; no sobrescritura.
- Fallo durante vínculos: rollback completo de documentos/vínculos de finalización.
- Dos finalizaciones concurrentes, replay y tres eventos únicos de fase.
- 95 correspondencias (93 de principal y dos de reserva), 100 vínculos, ámbitos protegidos por FK.
- Datos operativos, pólizas, personas, cola y demás tablas públicas ajenas a creación/auditoría de Lugares comparados sin cambios.
- Raw de reserva conservado; borrado rechazado; paquete principal/full contradictorio rechazado.
- Intentos SQL de documento ajeno al ledger o cierre sin vínculos rechazados.

Regresiones: 116 controles del aplicador, 111 del archivo principal/reserva y migraciones de base vacía/adopción/checksums/rollback/concurrencia. Comprobaciones locales adicionales: 199 unitarias, nueve CI, tipos, lint, formato, contratos y build protegido correctos. No se activó CI remota. No hay cambios de UI ni CUA nueva.

El fixture inicial tenía una huella calculada antes de añadir su inventario auxiliar; se corrigió para que ambas entradas se generen del mismo paquete. La validación rechazó ese desacuerdo en lugar de importar a pesar de él. Las pruebas finales mantienen esa comprobación.

Los clústeres y bases desechables se retiraron. Fixtures sintéticos reproducibles quedan como código de pruebas; no se conservaron bases de ejecución ni UUID ficticios como correspondencias del lote real. [Verificación resumida](verificacion-integracion-local-lugares-historia.json).

## Repetición

```sh
source scripts/local-env.zsh
node tests/registry-import/run-local.mjs local-history-catalogue
```

Grupo `localOnly`, fuera de la integración remota por defecto. Solo llama a fixtures; no admite ruta al lote real o credenciales de beta.

Logs privados: `.local-postgres/reviews/original-assignment-recovery-2026-12-28/pipeline-integrity-final.log`, `pipeline-final-regressions.log`, `pipeline-unit.log`, `pipeline-ci.log`, `pipeline-contracts.log` y `pipeline-build.log`.

## Pendientes reales

1. Aplicación institucional real: nueva lectura/versionado del destino, plan concreto de escritura y recuperación, permisos de ejecución y autorización separada. 0013/0014 **no fueron aplicadas a la base real**. No quitar el guard local para usarlas por analogía en producción.
2. Manejo explícito de catálogo preexistente/cambios de plan: el flujo actual se detiene; no incorpora coincidencias nuevas automáticamente.
3. Integración de lectura de historia en las vistas del portal y controles remotos/infraestructura, separados de la escritura local ya verificada. No contabilizar archivo o índices duplicados como asistencia.
4. No se ejecutó una prueba de importación del lote real ni de su volumen documental completo. Los 93 candidatos y todas sus decisiones siguen aprobados, pero esta etapa solo demuestra el flujo con fixtures.

No se requiere reconfirmar nombres, padres, tipos o estados de los lugares. El guard y las fases revisables impiden considerar esta verificación local como autorización de importación real.
