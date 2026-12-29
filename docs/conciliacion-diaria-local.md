# Etapa 4: conciliación diaria y finalización local

## Estado actual

La preparación anterior se completó funcionalmente en el alcance local: participación y horas por persona/fecha, resoluciones desde Coordinación, vigencia por dimensión y finalización diaria conectada a la evidencia. **Sin publicación ni migraciones en bases reales.** D1–D5 permanecen confirmadas. Esta entrega no completa el módulo de estadísticas ni la matriz exhaustiva de accesibilidad.

## Modelo y reglas

- 0022 conserva resoluciones diarias por salida/persona/fecha/dimensión sin convertir attendance_resolutions anteriores. Motivo, actor, snapshot y auditoría; solo inserciones desde el servicio.
- 0023 levanta el bloqueo preparatorio de 0021 e incorpora evidencia finalizada, resultados diarios efectivos y control diferido de cobertura al finalizar. Sin backfill: no se infieren días u horas de informes summary_v1 ni del archivo conciliado.
- Borrador no aporta evidencia. Finalizar exige campos actuales, confirmación, al menos una participación positiva, roster/versión vigentes y participación explícita de cada persona/día de la intersección informe–periodo individual. Participó requiere horas enteras 0–24; más de 12, observación. Fuera de cobertura no se acredita ausencia.
- Informe, reemplazo de declaraciones, finalización y auditoría se confirman juntos. Primero se guardan las declaraciones bajo borrador en la misma transacción y después se finaliza; cualquier error revierte todo. Después no se admite editar declaraciones mediante el servicio o trigger.
- No se validan actividades nuevas para admitir horas ni se modifican los campos de labores existentes.

## Vigencia y concurrencia

La resolución de participación compara report/persona/día/participación; la de horas compara también duración y estado efectivo de participación. Cambios de horas no invalidan participación por sí solos. Evidencia revisada removida/modificada invalida la dimensión afectada; nueva concordante mantiene la resolución positiva/negativa o de horas; nueva contraria exige revisión. Mantener pendiente no se transforma en cero ni presencia y evidencia nueva obliga a revisar.

La versión que viaja al formulario incluye también la última resolución de su dimensión; horas incluye además la resolución de participación. Dos decisiones simultáneas no se sobrescriben: una obtiene conflicto general. Reintentar la misma decisión, motivo y evidencia actuales no agrega otra resolución/auditoría. Los lectores calculan vigencia al consultar, no reescriben decisiones originales.

Horas oficiales requieren participación efectiva positiva. Coincidencia de horas de varios informes cuenta una vez; distintas horas quedan pendientes, no se promedian ni suman. Un desconocido no se transforma en cero. Coordinación puede elegir una duración declarada en evidencia finalizada y debe indicar motivo: no se inventan horas desde la conciliación. Cuando la participación es pendiente/no participó, horas no aplican o no se acreditan.

## Compatibilidad con asistencia anterior

La vista volunteer_attendance_evidence conserva las identidades y snapshots exactos de summary_v1. Agrega evidencia diaria con identificadores estables por salida/persona/fecha y versión derivada de participación efectiva, sin incluir horas. Los días negativos separados de días positivos no son contradicciones globales. Ausencia global diaria exige negativas para todo el periodo individual confirmado; con cobertura parcial no se infiere ausencia.

Un conflicto diario no resuelto se proyecta como caso global por conciliar; la resolución global anterior conserva alcance por salida y no genera horas ni decisiones por día. Las resoluciones diarias se consultan separadas y no heredan autorización de una resolución global. Los consumidores actuales de asistencia/Trayectoria utilizan la vista compatible; no se agregan todavía acumulados nuevos de horas/días a Trayectoria (etapa 5).

## Interfaz y contratos

Asistencia → Participación y horas por día muestra fuentes/70, duración efectiva, revisión por evidencia nueva e historial. Dos modales reutilizan RegistryModal/ActionModal y feedback: conciliar participación o horas; motivo obligatorio. Se preservan formulario ante fallo y confirmación solo tras commit. Server Action revalida sesión, UUID, unidad, estado, evidencia y versión bajo bloqueo de salida.

El formulario real del 70 habilita Finalizar para daily_v1 y la acción comparte el servicio tipado del informe. El contrato de éxito exige id/status y destino confirmados. Informes finalizados diarios muestran el detalle diario de solo lectura; los anteriores indican ausencia de desglose documental, sin reconstruirlo.

## Evidencia ejecutada

Node 26.13.1, npm 11.7.0 y PostgreSQL 18.7 con scripts/local-env.zsh. Bases y clústeres desechables; proveedores bloqueados/simulados.

- **daily-conciliation:** borrador excluido, cobertura incompleta, final correcto/bloqueado, horas concordantes/contradictorias, elección sin respaldo rechazada, dos resoluciones concurrentes, reintento sin duplicado, nuevas fuentes concordantes/contrarias por dimensión, participación global antes/después, rollback ante fallo de auditoría, declaraciones finalizadas inmutables, ausencia otro día sin conflicto global y cero correo.
- **daily-report:** upgrade desde esquema previo poblado y conservación del informe/inscripciones, validación runtime/SQL, rollback, límites y exclusión de borrador. El ensayo ahora restaura también las vistas de 0023; no se debilitaron las aserciones anteriores.
- **functional-actions y volunteer-participation:** regresiones del flujo anterior, rechazos y conservación, resoluciones globales versionadas, nueva evidencia concordante/contraria y ausencia de mensajes reales. Se adaptó la expectativa de la acción diaria sin roster: sigue siendo conflicto general, ya no un rechazo preparatorio de finalización.
- TypeScript y lint correctos. Build Next aislado, HTTP/Auth.js/cron y rechazo server-only correctos; sin base de aplicación/proveedores.
- **CUA con consumidor real local:** dos informes diarios discrepantes sembrados en fixture, no generados por el formulario del 70 en esta prueba. Coordinación abrió Asistencia y el modal de horas, mostró errores de decisión/motivo y llevó foco a decisión; corrección, guardado y recarga mostraron 4 horas e historial. En 390×844 se guardó participación y el documento midió 390 px sin desbordamiento horizontal. Se repuso viewport. SQL posterior comprobó exactamente dos resoluciones, una duración validada y cero mensajes. Evidencia agregada en [daily-verification.json](../tests/participation-visual/daily-verification.json).

Los primeros intentos detectaron una adaptación pendiente del ensayo de upgrade (el CHECK preparatorio ya no existe tras 0023) y una expectativa de error de roster en functional-actions; se corrigieron los tests conservando las reglas. No fueron fallos productivos ni se modificaron fuentes reales para pasar pruebas.

## Reproducción y límites

Integración: `source scripts/local-env.zsh`; `node tests/registry-import/run-local.mjs daily-conciliation daily-report functional-actions volunteer-participation`.

CUA: `node tests/participation-visual/fixture.mjs`, luego `node tests/participation-visual/seed-daily.mjs`; recorrido local Herramientas → Asistencia. La preparación valida host, puerto, data_directory y versión. `verify-daily.mjs` coteja los dos guardados y detiene el fixture; clúster/copia/active.json se retiran. Los scripts y evidencia agregada ficticia se conservan para reproducción.

Pendientes independientes: matriz completa del formulario diario del 70 (incluido finalizar mediante navegador), teclado/Escape/retorno/filtros bajo todas las variantes, lectores hablados, dispositivos físicos, otros motores, CI remoto y ensayo productivo. La finalización y persistencia están verificadas por servicios/SQL reales locales; no se presentan como un recorrido CUA completo de envío del informe. No se publicaron cambios ni se accedió a datos reales.

Actualización posterior: las [métricas básicas de Trayectoria](trayectoria-metricas-diarias-local.md) se integraron localmente en etapa 5. Las menciones anteriores a acumulados pendientes describen el alcance original de etapa 4; la auditoría integral sigue independiente.

Seguimiento posterior: la [auditoría final local de etapa 6](auditoria-final-participacion-diaria.md) registra las correcciones y verificaciones nuevas del conjunto; las evidencias anteriores conservan su fecha y alcance, sin publicación.
