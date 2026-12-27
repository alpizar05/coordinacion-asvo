# Lugares y convocatorias — etapa 4 local

Implementada la asociación opcional y su copia aprobada. **Solo local, con datos ficticios y PostgreSQL desechable.** La migración histórica permanece PAUSADA: no se leyó su lote ni se ejecutó el importador/revisor, no se resolvió su literal de unidad y no se modificó ese código. Se preservaron los cambios anteriores del workspace. Sin beta, proveedores reales, publicación, GitHub o workflows.

## Modelo y correspondencia

[0007_outing_place_snapshots.sql](../../migrations/0007_outing_place_snapshots.sql) añade `place_id` y `place_snapshot` nullable a **requests** y **outings**, FK restrictiva a places, índice parcial y coherencia de pares/formato/ID/ruta/etiqueta. No contiene datos, defaults de vínculos, inferencias por nombre ni backfill. Los textos actuales y todas las columnas anteriores se conservan; las nuevas columnas quedan null en registros anteriores. Se probaron preparación desde cero, adopción compatible/incompatible, segunda ejecución, checksums, fallo intermedio y concurrencia mediante el runner vigente. Los checksums anteriores y schema.sql no cambian.

- **requests** representa solicitud organizativa y datos comunes de una convocatoria automática; conserva la copia común junto a `outing_defaults.location`.
- **outings** representa salida/bloque y guarda su vínculo/copia efectivos junto a `location`.
- **outing_collections** sigue siendo una agrupación manual de miembros; no recibe otra fuente de datos comunes ni se crea por seleccionar un lugar. Tampoco se crea otra request al agregar un bloque a una convocatoria existente.
- Herencia/override sigue usando **location**. No se añadió una excepción paralela `place`. Una individual continúa editable directamente, sin «Personalizar este bloque». En series, la personalización del lugar afecta solamente al bloque; restaurar copia el conjunto común aprobado, sin reconstruirlo del nombre actual del catálogo.

El snapshot formato 1 guarda ID, versión y nombre de origen, ruta completa con IDs/nombres/versiones, etiqueta aprobada, procedencia de `location`, tipo de etiqueta (catálogo/personalizada), actor y momento técnico de aprobación. Al heredar se materializa esa misma copia aprobada: su actor/momento son de la aprobación de origen; la operación receptora tiene actor/fecha propios en auditoría. No contiene ficha completa, notas internas, logística, coordenadas, contactos, tokens ni respuestas de Graph.

`PlaceReference` proyecta solo identidad/nombre/ruta/versión/etiqueta para consumidores autorizados. Las presentaciones compatibles siguen usando el **texto guardado**; el resumen de Coordinación usa el snapshot. Ninguno depende de un JOIN al nombre vivo como única fuente. Renombrar, mover o desactivar un lugar no reescribe estas copias.

## Contratos, operaciones y permisos

- `place-association.ts`: validación pura de controles escalares y snapshots, proyección mínima. `keep` es el valor compatible de formularios anteriores; `select`, `label` y `detach` requieren confirmación expresa. Controles repetidos/File como texto son inválidos; se combinan los errores independientes con los validadores de creación/edición existentes.
- `outing-place-association.ts`: resolución transaccional y escritura/auditoría; no inicializa clientes escritores ni ejecuta consultas al importar. Reutiliza grants, políticas, consultas de jerarquía y bloqueo de etapa 2.
- `findOutingPlaces`: Server Action autenticada, contexto reconstruido/validado por el servidor (unidad de creación o recurso real para salida/request). Búsqueda por nombre **o ruta**, limitada a 25 resultados elegibles. DTO sin notas/historial/datos de otras convocatorias. Nombres repetidos se distinguen por ruta y, si la etiqueta completa coincide, por ID visible. No se descarga el catálogo completo al cliente.
- El selector permite revisar propuesta y texto actual. **Usar nombre propuesto** es una acción expresa; no cambia título, unidad, fechas, estado, cupo ni logística. La confirmación se invalida al cambiar la etiqueta o el contexto. Ninguna asociación copia fotos/condiciones del catálogo en esta fase.
- Cambiar el texto de un lugar vinculado exige elegir **etiqueta personalizada** o **retirar asociación**. Retirar conserva el texto aprobado, limpia ID/copia y audita el origen anterior. Las operaciones no modifican places.
- Nueva selección revalida lugar, cadena activa, token de versiones y permisos. Un token obsoleto es conflicto **general**: no se sustituye la propuesta por la ficha nueva. Lugar/cadena inactivos no admiten nuevas asociaciones.
- Conservar una asociación ya usada para corregir otros datos no consulta ni exige reactivar el catálogo. Etiqueta personalizada/desvinculación revalidan autorización, pero no convierten la asociación histórica en una nueva selección. Si restaurar herencia cambia a otro ID, se comprueba su elegibilidad; no se reemplaza su snapshot por la ficha viva.
- Crear bloques desde una fuente conserva su copia aprobada, con huella de origen y revalidación de elegibilidad. La huella canonicaliza el JSON validado, evitando falsos conflictos por el orden de claves de JSONB. El token de catálogo también participa en la comparación preflight/commit.
- Separar una agrupación conserva el lugar de origen en la nueva salida y lo revalida como asociación nueva antes de escribir. No cambia sus criterios de agrupación, cupos, estados, traslados o notificaciones. Un origen inactivo requiere revisar el lugar antes de crear esa nueva salida; no afecta correcciones ajenas del origen.

Se mantiene `FormResult`/`checkedFormResult`; los errores de asociación se adaptan a los contratos actuales, sin inferir éxito a partir de mensajes ni redirecciones de fallo. No se introducen servicios genéricos de formularios. Los callbacks, archivos preparados, pestañas, feedback/foco y contexto existentes se conservan.

## Transacciones, versiones y fotos

Las versiones de editor/serie existentes incluyen las nuevas columnas mediante sus hashes de filas; la creación conserva su pipeline con ledger/intención de fotos. No se modificaron reglas de confirmación, cancelación, cupos, FIFO, estados o notificaciones.

Orden de dependencias: **bloqueos de recurso del flujo existente → grants FOR SHARE → catálogo compartido**. Editor mantiene request/outing; datos comunes mantienen request y bloques ordenados; creación mantiene su orden actual de fuente/fotos/request. La rama de compatibilidad de gestión conserva su orden previo de recurso, sin refactorizarlo aquí. Los escritores de Lugares toman grants y catálogo exclusivo y no bloquean convocatorias: no se añade una dependencia inversa hacia estos recursos. El acceso por unidad nunca se deduce de la jerarquía.

Preflight y commit son transacciones separadas. No hay Graph con esos bloqueos retenidos. Selecciones nuevas comprueban de nuevo el token; cuando la copia heredada necesita consultar elegibilidad, el editor devuelve un token de validación y lo contrasta al confirmar. La creación incorpora el token a su snapshot de preflight. Cambios de fuente/recurso/catálogo durante el guardado dan conflicto, sin aplicar partes del formulario. Datos, fotos y selección permanecen para revisar/reintentar; no hay reenvío automático.

`writeOutingPlace` escribe dentro de la transacción del cambio de texto y registra antes/después y responsable en la auditoría vigente. Un fallo de auditoría revierte la operación. Texto libre sin asociación conserva su auditoría previa, sin inventar eventos extra de Lugares. La cola y los efectos posteriores al commit permanecen en sus flujos originales. La selección no genera correos nuevos.

En datos comunes se conserva el **alcance existente**: campos seleccionados, confirmación, lista esperada de bloques/estados/versiones, autorización de todos y aplicación solo a editables que heredan el campo. No se agregó una selección arbitraria de subconjuntos de bloques. «Alcance parcial» probado significa seleccionar Lugar conservando título/unidad/fotos, respetando overrides y cerrados.

## Implementación UI

Integrados `NewOutingForm`, `OutingEditor` y el editor común automático con un selector compartido pequeño. No se añadieron pantallas maestras nuevas. Campos/feedback, secciones, modales, galería y franja temporal vigentes se reutilizan. El selector solo prepara una elección; **buscar no escribe**.

- El alta independiente admite texto libre o catálogo; varios periodos reciben el mismo conjunto aprobado y sus cupos/inscripciones propios.
- Nuevo bloque muestra vínculo y copia de origen; no consulta datos internos del maestro para llenar la ficha ni crea otra serie.
- Bloques heredados mantienen los controles de vínculo deshabilitados mientras usan dato común. Personalizar habilita la edición del grupo location; al volver a común no se manda una selección oculta como excepción.
- El editor común mantiene deshabilitado el selector hasta seleccionar explícitamente «Actualizar estación o lugar». La sección de revisión sigue mostrando el alcance de bloques.
- Los IDs/ARIA del feedback provienen de los componentes existentes; `placeMode` y `placeId` se asocian a controles visibles, la confirmación a su checkbox. Se amplían dependencias de corrección sin borrar errores ajenos. Los conflictos generales permanecen en el resumen.

No se cambian las rutas/criterios del sistema de navegación. El editor conserva su regreso actual y los filtros/posición existentes; esta etapa no acredita de nuevo toda la matriz de navegación ni de accesibilidad.

## Verificación ejecutada

Node **26.13.1**, npm **11.7.0**, PostgreSQL **18.7**, con `scripts/local-env.zsh`.

| Comprobación | Evidencia y límites |
| --- | --- |
| Tipos, lint, formato configurado | Logs en tests/places-outings-visual; sin dependencias nuevas. |
| Unitarias | **143 correctas**: cuatro nuevas de controles opcionales/malformados/múltiples, snapshots/DTOs y alcance de validación. No es medición global de cobertura. |
| Contratos | Barreras server-only y dependencias; 79 acciones/handlers inventariados. Inspección estática no sustituye permisos efectivos. |
| Asociación SQL | **30 controles**: individual/multiperiodo, fuente existente, texto anterior, etiquetas/desvinculación, override/restauración, ámbito común parcial y cerrados, permisos, cambios de catálogo, conflicto preflight/commit, bloqueo compartido/exclusivo y rollback de auditoría, agrupación vinculada y reintento sin duplicado. |
| Regresiones SQL | Editor, formularios/series, serie manual, agrupaciones y fotos reales con Graph simulado. Se actualizó el inventario obsoleto de migraciones de la prueba de fotos y la comparación de adopción conserva todas las columnas anteriores, comprobando además null en las nuevas. No se quitaron pruebas para lograrlo. |
| Fotos + lugar | Graph simulado modifica el catálogo durante PUT: el commit se rechaza sin convocatoria parcial, permite reintentar con selección revisada y deduplica el éxito sin otra carga. Se ejecuta también la prueba anterior de que PUT no sostiene filas de recurso bloqueadas. |
| Lugares/autorización | Regresión de 51 controles de etapa 2 y llamadas directas a la nueva búsqueda: sin sesión, admin solo, unidad ajena y unidad autorizada; esquema/migraciones en destino desechable. |
| Compilación | Webpack/HTTP de seguridad en copia aislada sin env, base de aplicación ni proveedores. |

Los problemas detectados y corregidos durante las comprobaciones fueron una sintaxis TypeScript no admitida por strip-only de Node (se usó declaración de propiedad explícita), la huella sensible al orden de JSONB y dos expectativas de pruebas anteriores que no contemplaban columnas/migraciones aditivas. La última comparación conserva datos anteriores y exige nuevos vínculos nulos: no debilita la preservación. Se reforzó la relectura transaccional de permisos también en etiqueta/desvinculación. No se modificaron reglas para facilitar fixtures.

### CUA y commits reales de la copia local

[Resultados/huellas](../../tests/places-outings-visual/verification.json), [persistencia](../../tests/places-outings-visual/persistence.json), [matriz específica](matriz-visual-convocatorias.json). Copia de app/lib sin env reales; PostgreSQL nuevo puerto reservado 55529 y Next local 3047, red externa bloqueada. Fixtures: 28 lugares ficticios, 2 requests, 3 salidas iniciales y imágenes locales sintéticas. No se usan datos del lote real.

- **Desktop 1366×900:** vincular un lugar desde edición individual, confirmación requerida, conservación del título/unidad y guardado; nuevo bloque a partir del enlace de fuente observado, foto conservada y retorno a la misma request con 3 bloques; override únicamente de location en un bloque, manteniendo título/unidad heredados.
- **Celular 390×844:** cambio de etiqueta sin decisión explícita produce error junto a Vínculo; elección de etiqueta personalizada, confirmación y guardado conservando ID; cambio común de Lugar con selector, sección de revisión y confirmación. Se comprobaron foco en `placeConfirm`/Vínculo, conservación tras errores y ausencia de overflow en las vistas observadas.
- **Renombre posterior:** se cambió únicamente nombre/versión del catálogo ficticio mediante el helper de prueba (inyección SQL, no operación de gestión con auditoría). Igualdad SQL de salidas antes/después; una recarga CUA sigue mostrando «Área ficticia del Norte», versión de origen 1, aunque el catálogo ya tiene otro nombre/version. No se atribuye ese renombre de fixture a la UI maestra.
- **SQL final:** 2 requests, 4 salidas, 0 agrupaciones manuales nuevas, 4 fotos activas, 0 correos y 0 mensajes demo. El bloque añadido conserva request_id, la excepción apunta al lugar propio, el hermano conserva el común y el texto personalizado mantiene su vínculo.

Estas operaciones CUA usan acciones y persistencia reales locales, sin un callback de éxito ficticio. La regresión de Graph usa dobles y es una evidencia distinta. El refuerzo final de permiso de etiqueta/desvinculación se validó en SQL y tipos/build; no se repitió toda la CUA tras ese cambio de servidor. La desambiguación de rutas idénticas se verificó estáticamente; el fixture de CUA tiene rutas distintas.

El primer acceso del navegador demoró y agotó el timeout de la herramienta aunque la página ya estaba abierta; se recuperó el tab existente con su API documentada. El nuevo bloque se abrió por el href local observado. No se sustituyó CUA por otro controlador ni se convirtió el timeout en una prueba aprobada. Se restauró viewport y se cerró la pestaña creada. La aplicación/copia y el clúster fueron retirados después de obtener evidencia.

## Repetir y pendientes

```sh
source scripts/local-env.zsh
npm run test:unit
npm run test:contracts
npm run test:places
npm run test:places:outings
npm run test:security:build
```

Para recorrer la copia ficticia con CUA:

```sh
source scripts/local-env.zsh
npm run test:places:outings:visual
# http://localhost:3047/audit/places                edición individual
# http://localhost:3047/audit/places?target=series  datos comunes
# http://localhost:3047/audit/places?target=new     alta independiente
# Ctrl+C al terminar; esperar confirmación de limpieza.
```

El helper `node tests/places-outings-visual/state.mjs rename` exige el clúster reservado y los recorridos documentados previos; verifica conteos/relaciones e inyecta el renombre solo en ese fixture. No es herramienta de migración ni acepta destino productivo.

Pendientes separados: CUA de alta independiente/multiperiodo, retirada/restauración y conflictos durante fotos en todos los viewports; matriz completa de teclado/contexto; lectores hablados, dispositivos físicos, otros motores, 320px/zoom/forced-colors y CI remota. No se declara accesibilidad integral. La logística del catálogo y política de copias públicas (etapa 5), fotos maestras/protección de referencias (6), funcionarios/contactos (7) y auditoría global (8) siguen aparte. Los campos logísticos existentes del formulario siguen funcionando, pero no reciben datos del maestro por esta asociación.

Para una publicación futura deben coordinarse migraciones 0006/0007 y código con autorización expresa. No se aplicaron en base persistente, beta o producción ni se configuraron proveedores. Ninguno de estos cambios autoriza retomar la migración histórica.

## Continuación local

La [etapa 5 de información y logística](logistica-y-snapshots.md) amplía copias por campo y origen. Las limitaciones anteriores describen el alcance histórico de etapa 4; no deben usarse para considerar pendiente esa implementación local ni para completar su matriz visual ampliada.
