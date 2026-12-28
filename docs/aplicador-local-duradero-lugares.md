# Aplicador local duradero de Lugares

## Alcance

Implementado y verificado **solo para bases locales desechables del ejecutor**. No existe un comando de aplicación a producción ni un bypass de entorno. No se usaron datos reales, el lote conciliado ni proveedores; el plan real preparado permanece sin ejecutar.

El ensayo usa **93 fichas y 1345 correspondencias completamente ficticias**, con padres, dos nombres de una sede, destinos múltiples y un lugar desconocido sin destino. La cantidad es una prueba de escala de este caso, no una constante universal del aplicador.

## Registro duradero e idempotencia

Migración aditiva **0013_local_place_catalogue_application**, ejecutada únicamente en bases desechables:

| Registro en asvo_history | Función |
| --- | --- |
| place_catalogue_batches | Namespace estable, plan y huella inmutables, actor inicial, huella del catálogo y estado completado. |
| place_catalogue_members | Referencia de candidato → UUID real de ficha, versión confirmada y actor de creación; referencia única por namespace y UUID sin reutilización entre miembros. |
| place_catalogue_correspondences | Originales/procedencias y destinos UUID/versiones, incluidos múltiples destinos y listas vacías para desconocidos. |
| place_catalogue_events | Inicio, creación de cada miembro y finalización; eventos únicos y no modificables/borrables. |

`lib/local-place-catalogue.ts` expone `reviewLocalPlaceCatalogue` y `applyLocalPlaceCatalogue`. La revisión no escribe; devuelve huella, progreso y bindings duraderos. La aplicación exige confirmación explícita de esa revisión. Cada llamada relee permisos reales del sujeto; no acepta grants aportados como sustituto de PostgreSQL.

Se reutiliza la preparación pura del anexo y el servicio de Lugares. `createPlaceInTransaction` comparte la misma lógica que `createPlace`, incluidas validación, autorización, bloqueo, idempotencia, cadena del padre y auditoría. No se agregó un segundo INSERT de fichas fuera de ese servicio.

**Atomicidad por paso:** creación de ficha + auditoría normal + miembro duradero + evento + huella del catálogo se confirman en una transacción. Si falla el registro del miembro, la ficha y su auditoría se revierten. En el último paso, correspondencias y marca de finalización pertenecen a esa misma transacción: un fallo deja el lote recuperable en 92, sin una ficha 93 huérfana ni un falso completado.

Los pasos anteriores confirmados se conservan. `stepLimit` permite ejecución acotada; `saved=true, completed=false` significa progreso parcial duradero, **no lote finalizado**. No hay consumidores UI ni confirmación visual añadidos; cualquier futura interfaz debe distinguir ese resultado de `completed=true`.

El namespace y la huella del plan son el contrato duradero entre ejecutores. Otro coordinador general autorizado puede revisar y reanudar sin recrear miembros, aunque cambie el actor. La idempotencia entre actores procede del registro común bloqueado, no de asumir que `creationIntent` del servicio normal tiene alcance global.

## Concurrencia y cambios del destino

- Guard previo a escrituras: host local, nombre `asvo_integration_test_<32 hex>`, PostgreSQL 18.7, esquema public y directorio temporal del ejecutor comprobados mediante SQL. Un proxy con host remoto es rechazado antes de iniciar una transacción de aplicación.
- Permisos verificados dentro de cada transacción; locks de grants, catálogo y tabla de lugares protegen el estado revisado y el commit.
- Inicio exige catálogo vacío si no hay un lote previo. No se adoptan coincidencias por nombre, alias o parecido ni se generan bindings para fichas preexistentes sin un plan explícito.
- El mismo namespace con otro plan se rechaza. No se repiten transformaciones ni se habilita automáticamente una versión nueva del lote.
- La huella completa del catálogo detecta cambios manuales/concurrentes entre commits. Ante cambios, se detiene sin sobrescribirlos; hace falta una revisión y un procedimiento explícito de conciliación, no un retry ciego.
- Dos ejecutores se serializan y comparten miembros. Una revisión inicial que quedó obsoleta se rechaza; el operador puede obtener una nueva revisión y reanudar.
- Una respuesta perdida después del commit se presenta como resultado no confirmado. La recuperación consulta el progreso persistido y no repite un miembro ya confirmado.

El guard local es deliberado. No hay modificaciones de permisos reales ni de Graph, correo, SharePoint, cupos, asistencia o estados operativos.

## Pruebas realizadas

**116 controles de integración**, además de aserciones de integridad, con PostgreSQL real desechable:

- Revisión sin escrituras, confirmación requerida, permisos falsificados y revocación posterior.
- Respuesta perdida después del primer commit: ficha y miembro existen; no se devuelve éxito falso y otro actor reanuda hasta diez.
- Fallo de ledger: rollback de ficha, auditoría y progreso del paso.
- Pausa explícita en 92; fallo de correspondencias en el último paso revierte el cierre completo; reintento posterior correcto.
- Dos ejecutores concurrentes, replay por otro actor y ausencia de miembros/eventos duplicados.
- 93 fichas con padres, tipos, activos, versiones y nombres correctos; un plan duradero JSON real, no texto doblemente serializado.
- 1345 correspondencias ficticias persistidas; cuatro destinos en un campo y cero destinos en un desconocido, sin inventar salidas.
- Rechazo de otro plan para el namespace, alteración posterior del catálogo y borrado de ledger; conservación de tablas operativas y cola.

La prueba final usa el volumen de 1345 correspondencias; no sustituye por datos reales los fixtures. Las bases y el clúster se retiran al terminar.

Regresiones ejecutadas:

- Creación previa: 108 controles; módulo Lugares: 51.
- Archivo histórico principal y reserva: 111 controles, con tablas públicas intactas y proveedores bloqueados. No equivale a importar el lote real mediante el nuevo ledger: prueba los servicios archivísticos existentes.
- Migraciones: base vacía, adopción compatible/incompatible, preservación de filas/marcas, segunda ejecución, checksum alterado, rollback y concurrencia. 0013 solo local; no aplicada a beta.
- 198 unitarias, nueve comprobaciones CI locales, tipos, lint, formato y contratos.
- Build de producción aislado protegido: correcto; cabeceras/rutas reales y rechazo server-only, sin base de aplicación o proveedores. La primera ejecución quedó bloqueada por el sandbox y la ejecución autorizada completó el control.

Durante la comprobación final se detectó y corrigió la doble serialización JSON al guardar las correspondencias. Se añadió validación runtime y restricciones de forma JSON en 0013; la prueba verifica plan como objeto y destinos como array. La evidencia final sustituye las ejecuciones fallidas de diagnóstico; no se eliminaron casos para obtener un resultado positivo.

Sin cambios de UI: no corresponde nueva CUA. Las evidencias de accesibilidad previas y los pendientes remotos siguen separados.

## Repetición y evidencia

```sh
source scripts/local-env.zsh
node tests/registry-import/run-local.mjs local-place-catalogue
```

Solo fixtures. El grupo `local-place-catalogue` queda explícitamente `localOnly` y fuera de la integración remota por defecto. No se activaron workflows.

Evidencia privada en `.local-postgres/reviews/original-assignment-recovery-2026-12-28/`:

- `durable-place-scale-acceptance.log`: aceptación final con 93/1345 ficticios.
- `durable-place-final-ledger.log`: migración final y aplicación local.
- `durable-place-final-integration.log`: regresión archivística tras corregir serialización.
- `durable-place-integration.log`: regresiones de servicios de creación, Lugares y migraciones.
- `durable-place-unit.log`, `durable-place-ci.log`, `durable-place-contracts.log`, `durable-place-format.log`, `durable-place-build.log`.

[Verificación resumida](verificacion-aplicador-duradero-lugares.json).

## Pendientes reales

1. **Destino real y aplicación institucional:** no están habilitados por este módulo local. Requieren diseño de autorización/despliegue, plan de escritura revisable, nueva lectura del catálogo, respaldo/recuperación y autorización independiente. No quitar el guard local para usarlo contra beta.
2. **Catálogo preexistente o cambios de plan:** diseñar selección y resolución de conflictos si aparecen fichas o revisiones nuevas. El aplicador actual se detiene en lugar de fusionar o sobrescribir.
3. **Integración de extremo a extremo del ledger con la importación histórica real:** generar/revisar las selecciones del archivo principal y reserva, con las versiones efectivas, y probar la composición completa con fixtures. El ledger conserva correspondencias, pero no dispara importación, crea salidas, acredita asistencia o envía mensajes.

No quedan decisiones pendientes de clasificación/estado para los 93 candidatos aprobados. Las limitaciones anteriores son técnicas y de autorización de aplicación, no motivos para reabrir la conciliación.
