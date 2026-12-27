# Fotografías de Lugares — etapa 6 local

Implementada la galería propia y su reutilización explícita en convocatorias, bloques y fotos comunes de series. **Solo local, datos ficticios, PostgreSQL desechable y Graph simulado.** No se publicaron cambios ni se accedió a beta, SharePoint, permisos reales o credenciales reales. La migración histórica continúa **PAUSADA**: no se abrió su lote ni se ejecutaron sus comandos o transformaciones.

## Modelo, autorización y límites

[Migración 0009](../../migrations/0009_place_photos.sql) crea `place_photos`: lugar, posición/portada, versión, descripción, crédito, autorización explícita/responsable/momento, original y derivados vigentes. Añade referencia restrictiva `source_place_photo` y `place_photo_snapshot` a fotos de salidas y fotos comunes; la galería de lugares permite también referencia a una foto de origen. Las columnas nuevas de galerías anteriores quedan null: no hay inferencias, backfill, cargas ni reconstrucciones históricas. Se preservan las migraciones anteriores y sus checksums.

Se conserva el límite de **seis fotos por convocatoria**. Para esta implementación local se usa también un máximo de seis fotos **propias** por lugar, reutilizando el límite conservador vigente; las fotos ofrecidas de superiores no se agregan a esa cuenta hasta elegirlas. No se declara aprobada una política institucional más amplia de tamaño de galería D03. Cambiar ese límite requeriría revisar validación, UI y la restricción SQL en otra migración.

- `places.photos.manage`: **Coordinación general**. Administración sola y Coordinación por unidad no gestionan ni editan la galería maestra.
- Selector para convocatoria: permiso actual del destino y unidad, cadena elegible y autorización de uso de la foto. No concede acceso a ficha interna/historial/contactos.
- Selector para gestionar un lugar: general; permite elegir fotos propias/superiores de su cadena activa. No es un nuevo catálogo global de fotografías ni una importación de originales de cualquier URL.
- Lectura interna de galería propia: general, también si el lugar queda inactivo. La inactividad impide nuevas selecciones desde la cadena; no borra fotos ni modifica copias aprobadas.
- El editor conserva su contrato de autorización inyectado para fotos de la galería **anterior de convocatorias**. El adaptador de servidor le entrega los permisos vigentes. Las nuevas fuentes de Lugares siempre releen permisos y cadena en PostgreSQL; no aceptan esa compatibilidad como permiso para administrar el maestro.

La carga exige autorización de publicación. Las fotos reutilizadas deben provenir de una referencia autorizada y disponible; su elección y metadatos se confirman en PhotoDialog y en el guardado del formulario que prepara la galería. No se copian archivos por pertenencia, nombre o proximidad. La primera posición es la portada; orden y selección son expresos.

## Copias y procedencia

Cada copia conserva el original ya existente y derivados aprobados; **no hace otro PUT por lugar, bloque o convocatoria**. El snapshot guarda foto/lugar/versión de origen, ruta con versiones, descripción/crédito originales autorizados, responsable e instante de incorporación. Los metadatos editados para el destino se guardan en sus propias columnas. La procedencia validada no contiene credenciales, rutas de Graph, contactos ni ficha maestra completa.

Cambiar descripción, crédito, portada, orden, jerarquía o estado del catálogo no reescribe las fotos de convocatorias anteriores. Las fotos comunes siguen propagándose por el contrato `photos` de `outing_overrides` y el alcance explícito vigente: solo bloques editables que heredan. Las personalizaciones quedan intactas. Clonar/separar bloques y restaurar fotos comunes conservan las referencias/snapshots; no se implementa otra herencia de galería en paralelo.

La galería de un lugar ofrece fotos de cada superior con su ruta y versión, sin seleccionar ninguna automáticamente. La gestión propia permite agregar, editar, ordenar/portada y retirar referencias. No hay botón o endpoint de eliminación física del original. Retirar usa `position=null` y conserva la fila, autorización y procedencia histórica.

## Implementación y consumidores

| Área | Archivos / comportamiento |
| --- | --- |
| Tipos y runtime | [place-photo-types.ts](../../lib/place-photo-types.ts): selección exacta por lugar/token, snapshot versionado, validación de FormData repetido/File y datos históricos. `photo-metadata.ts` conserva el contrato anterior y proyecta propiedades conocidas, sin casts amplios nuevos. |
| Fuente/consulta/copia | [place-photo-sources.ts](../../lib/place-photo-sources.ts): DTO mínimo, autoriza antes de bytes, tokens de cadena/foto y copias SQL de referencias/derivados. Las tablas de destino son explícitas. |
| Gestión | [place-photo-management.ts](../../lib/place-photo-management.ts), [acciones](../../app/actions/place-photos.ts), [PlacePhotos](../../app/coordinacion/lugares/place-photos.tsx) en ficha de Lugares. Versión del lugar/galería, auditoría e historial atómicos. |
| Convocatorias | NewOutingForm, OutingEditor y AttachPhotos agregan la consulta explícita al PhotoDialog compartido. La elección se conserva en el payload existente y se revalida en servidor. Alta multiperiodo, edición, herencia y selección de portada conservan sus flujos. |
| Serie común | CommonPhotos permite elegir entre galería de un bloque y fotos del lugar/superiores; reemplazo revisable con orden/portada, selección `photos` y confirmación final de bloques. No se hacen cargas desde este selector: para subir originales se usa la galería de lugar o un bloque autorizado. |
| Modal | PhotoDialog añade carga opcional de galería autorizada; los consumidores anteriores conservan su API. Mantiene verdes/blancos, errores compartidos, archivo/metadatos/pestaña, busy/finally y distinción prepared/saved. Consultar también bloquea pestañas y cierre hasta recuperar controles. |

Se mantienen `FormResult`, `checkedFormResult`, `checkedPhotoResult`, resumen navegable y asociaciones ARIA. No se interpretan mensajes como éxito. Errores de formato/archivo corresponden al campo; proveedor, permisos o cambios de fuente/versiones son generales. Las franjas temporales aparecen solo después de un resultado confirmado.

No se guardan archivos, tokens o fichas en localStorage. El estado local del modal se conserva tras fallos; no se promete conservar Files tras una recarga completa del navegador. Los conflictos de versión requieren revisar el estado actual, sin actualizar silenciosamente la selección ni resolver un merge por similitud.

## IO, concurrencia y limpieza

Se reutiliza **withPhotoUploads**, sin otro proveedor ni otro ledger:

1. Autorizar metadatos del destino antes de leer/preparar bytes.
2. Preparar Sharp fuera de transacción.
3. Validar versiones, fuentes y límites en transacción corta.
4. Registrar intención/concesión y realizar Graph fuera de locks.
5. Confirmar con permisos/versiones/límites revalidados y auditoría atómica.

Gestión de catálogo toma grants y bloqueo exclusivo de catálogo, en el orden de los escritores de Lugares. No adquiere bloqueos sobre salidas mientras sostiene ese catálogo: su selector reutiliza fuentes de la cadena de Lugares. Los destinos de convocatorias conservan recurso → grants → catálogo compartido. Un token vincula ID y versiones de toda la cadena y de la foto; editar o retirar la fuente entre selección y guardado causa conflicto. No se sustituye por una foto/version nueva.

El ledger conserva reintentos, reservas, fencing, aceptación incierta y recuperación de commit existente. El estado attached reconoce ahora fotos de Lugares. Los tres controles de referencias de compensación incluyen `place_photos`, **sin filtrar posición ni actividad**; las fotos retiradas y snapshots vinculados siguen protegidos. Se conserva el control de galerías de salida/comunes y la tabla histórica opcional ya existente. Un trigger nuevo usa la misma función de protección de referencias de 0002 para impedir insertar un original que entró en limpieza/eliminación.

Solo archivos generados por el ledger pueden compensarse; las copias de galería no generan cargas nuevas compensables. Se revisan referencias antes de DELETE y las nuevas referencias se cercan con el lock de la fila del ledger. El IO externo permanece fuera de transacción. Un resultado incierto mantiene su ruta registrada: no se declara que un 404 prueba que el PUT no ocurrirá tarde.

**No se ejecutó el limpiador contra SharePoint.** La integración usa el adaptador real Graph con fetch simulado y realiza DELETE únicamente en un Map ficticio. El fixture CUA usa otro doble local de PhotoStore, con demora y primer fallo, mientras conserva autorización, Sharp, ledger, SQL y acciones reales. Estas dos evidencias se distinguen de una operación externa real.

Para una publicación futura habría que coordinar **0009 antes del código y cualquier ejecución del compensador actualizado**, además de las etapas locales 0006–0008 todavía no publicadas. Si falta la tabla nueva, no se debe ejecutar ese compensador: no puede comprobar todas las referencias. No se cambió cron, proveedor, caché pública ni configuración real.

## Endpoints y proyección pública

`/api/lugares/fotos/[id]` es **privado** y requiere contexto autorizado. Comprueba permisos y pertenencia de la fuente antes de seleccionar el derivado; no entrega el original, redirects a Graph o metadatos de almacenamiento. Responde 404 al no autorizado y `private, no-store` al permitido. General puede leer su galería inactiva; reutilización por unidad exige cadena disponible y recurso permitido.

El endpoint público existente `/api/fotos/[id]` sigue consultando **solo fotos de salidas** y su autorización vigente. No se amplió mediante un UNION al catálogo. La referencia interna no convierte una foto en pública: solo el derivado de la copia de una convocatoria autorizada se sirve conforme a sus reglas anteriores. PDP/colecciones no reciben snapshots, actor, IDs del original o ficha interna. Se comprobaron las respuestas concretas observadas, sin declarar privacidad o accesibilidad global de toda la plataforma.

## Verificación ejecutada

Runtime activado con scripts/local-env.zsh: **Node 26.13.1, npm 11.7.0, PostgreSQL 18.7**. No se instalaron dependencias. [Registro](../../tests/places-photos-visual/verification.json), [persistencia CUA](../../tests/places-photos-visual/persistence.json) y [matriz](matriz-visual-fotografias.json).

| Método | Evidencia / límites |
| --- | --- |
| Unitarias | **151 correctas**. Cuatro nuevas sobre selección/snapshot, controles repetidos/File, metadatos del editor y matriz de permisos. No se afirma cobertura global. |
| SQL / Graph simulado | **35 controles de place-photos**: autorización antes de bytes, ausencia de locks durante PUT, reintento y concurrencia, límite/portada, fuentes de ancestros, no herencia implícita, originales compartidos, endpoints privados, alta multiperiodo y fotos comunes, overrides, fuente obsoleta, permiso revocado, fallo de persistencia, timeout, protección retirada/histórica y fencing, inactividad y ausencia de comunicaciones. |
| Server Action real | El último grupo sustituye exclusivamente PhotoStore en la carga de módulo de prueba. Verifica error de proveedor general, File conservado en FormData, reintento confirmado y repetición sin otra referencia/PUT. No se sustituye autorización, validación ni SQL. |
| Regresiones | photo-uploads, place-associations (30), place-information (34), outing-editor, outing-forms, manual-series-contracts, legacy-operation-contracts, autorización y esquema/migraciones. Se amplió la comparación de adopción a outing_photos y se comprueban referencias nuevas null en galerías anteriores. No se quitaron aserciones antiguas. |
| Tipos/lint/formato/contratos | Correctos; 15 barreras server-only, 17 servicios y 83 entrypoints inventariados. Inventario estático no sustituye pruebas de permisos. |
| Build | Next/Webpack y HTTP de seguridad en copia aislada, sin env reales, base de aplicación o proveedores; rechazo server-only comprobado. |

La revisión detectó imports por delante de directivas de cliente/servidor en consumidores afectados; se corrigió su posición para que la frontera sea reconocida por AST/Next, sin cambiar su función. También se conservó expresamente la autorización inyectada de la galería anterior del editor, en vez de exigir grants adicionales a sus pruebas de caso de uso. No se alteraron permisos de fixtures para ocultar esa incompatibilidad. No se debilitó ninguna prueba o snapshot.

### CUA nueva y persistencia real ficticia

Copia temporal en **3049**, PostgreSQL desechable **55531**, red externa bloqueada. General ficticio, 28 lugares, 2 requests, 3 salidas y fotografías sintéticas. No son datos del lote real. Desktop **1366×900** y celular **390×844** medidos.

- Catálogo real: subir fichero fictitious.png; descripción, crédito y autorización. Doble clic y respuesta demorada: ambas pestañas, cierre/cancelar y envío bloqueados. Primer fallo mantiene modal, archivo/metadatos/selección. Reintento móvil conserva datos y confirma una sola foto. Retorno al disparador observado. `scrollWidth=390` en el estado móvil medido.
- Convocatoria real móvil: selector ofrece foto de un superior con su origen, elección explícita, preparación sin persistir, cambio de portada y guardado del editor. La PDP muestra la copia y su crédito; se comprobó carga del derivado (12 px del fixture) y ausencia de `original_drive`/`place_photo_snapshot` en HTML.
- Serie real desktop: origen Lugar/superiores, selección preparada, alcance `photos`, revisión/confirmación de bloques y guardado común en dos bloques. SQL verifica la propagación; los casos personalizados se verifican por integración separada.
- Edición posterior de descripción en la ficha maestra: la PDP conserva «Foto ficticia del área» aunque el maestro ya dice «Foto maestra revisada ficticia». No se atribuye esa comprobación a un mero callback simulado.
- SQL final: 2 requests, 3 salidas, 1 foto de lugar; un original compartido con 3 copias activas de salidas y la foto común. Dos elementos de upload: primer intento incierto pendiente y uno attached. Dos auditorías de lugar (alta y edición), cero mensajes demo/outbox. No se generó otra carga al copiar. La base/copia se retiró después de registrar la evidencia.

El fallo de proveedor se observó inicialmente junto al selector de archivo. Se corrigió después a **error general**, coherente con el patrón existente; la clasificación final se verificó en la Server Action real con proveedor simulado. No se repitió CUA de esa presentación general: la captura inicial se conserva como evidencia histórica del defecto, no como diseño final. La conservación del archivo y el bloqueo de controles sí se observaron. Los ajustes finales de etiquetas de bloques (fechas) y ocultación de ordenamientos sin efecto se comprobaron por tipos/build, sin presentarlos como nueva evidencia visual.

## Reproducir y pendientes separados

```sh
source scripts/local-env.zsh
npm run check
npm run lint
npm run format:check
npm run test:unit
npm run test:contracts
npm run test:places:photos
npm run test:security:build
# Para CUA, sin env reales ni servicios externos:
npm run test:places:photos:visual
# http://localhost:3049/audit/places?target=catalogue
# http://localhost:3049/audit/places          editor individual
# http://localhost:3049/audit/places?target=series
# http://localhost:3049/audit/places?target=new
# Ctrl+C; esperar confirmación de limpieza.
```

`tests/places-photos-visual/state.mjs` solo consulta el clúster reservado tras comprobar host/puerto/directorio/versión; exige haber realizado los recorridos para guardar evidencia. No es un importador ni herramienta para base persistente.

Pendientes: matriz CUA completa de alta/nuevo bloque, gestión por unidad y rechazo por rol con UI, copiar a otra ficha de lugar, límites/retirada/restauración y conflictos prolongados en todos los viewports; nueva presentación general del error de proveedor; foco/teclado/contexto exhaustivos, lectores hablados, dispositivos físicos, otros motores, zoom/forced-colors y CI remota. El grafo de referencias/fencing y los casos de concurrencia tienen pruebas SQL/Graph simulado; no se convierten en verificación de infraestructura real. No se usó un lector hablado ni se certifica accesibilidad integral.

Funcionarios/contactos (etapa 7 condicionada), auditoría global (8), infraestructura y retención siguen aparte. No hay borrado automático nuevo ni política institucional de retención. No se modificaron cupos, estados, espera, auditoría de inscripciones, notificaciones o informes del 70. Ninguna implementación o prueba de este módulo autoriza retomar la migración histórica.

## Revisión posterior — etapa 8

La [auditoría integral](auditoria-final.md) repitió CUA de la clasificación final del proveedor: error general observado en móvil y desktop, archivo/metadatos retenidos y reintento desktop con persistencia SQL. Esa limitación visual concreta de este informe queda cubierta por la evidencia nueva; la matriz restante conserva sus pendientes. Las capturas del defecto inicial siguen siendo históricas.
