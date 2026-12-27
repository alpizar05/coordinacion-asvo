# Diseño y contrato del módulo de Lugares — etapa 1

Estado histórico de esta etapa: **diseño documental local; módulo no implementado al preparar el diseño**. Posteriormente se implementó y verificó solo la [base local de etapa 2](base-y-permisos.md); el resto del módulo continúa pendiente. Se revisaron código, esquema versionado, consumidores y pruebas existentes como archivos; no se ejecutaron SQL, migraciones, clientes de base, proveedores, build o pruebas funcionales. No se modificaron permisos reales ni se publicó. Los cambios locales anteriores se conservan.

La migración histórica permanece **PAUSADA**. No se abrió su lote, no se ejecutó el revisor/importador, no se diseñó su representación histórica ni se reinterpretó su clasificación de unidad. Este catálogo es una funcionalidad independiente; no autoriza poblarlo con fuentes históricas, vincular convocatorias por similitud o reanudar aquella tarea.

## 1. Qué está definido y qué es una propuesta

Definición solicitada por el usuario:

- Gestión de Lugares desde el portal de Coordinación por **Coordinación general**.
- Lugares con ficha propia, jerarquía multinivel y ramificaciones: un lugar puede extenderse de otro.
- Áreas de conservación, ASP, sectores y otros sitios; integración con convocatorias, logística, fotos y funcionarios asociados.
- Reutilizar información sin alterar fichas superiores, lugares hermanos o convocatorias anteriores.
- Implementación futura por etapas locales; sin publicación ni migración de datos reales.

El contrato recomendado de las secciones siguientes concreta esas necesidades. Los nombres de tablas/operaciones, límites de formularios y detalles de presentación son **propuestas para las etapas de implementación**, no evidencia de objetos existentes. Las decisiones de alcance sensibles pendientes se enumeran en la sección 15. Preparar este documento no las presenta como aprobadas ni ejecutadas.

## 2. Inventario contrastado con el código

| Área actual | Evidencia local | Consecuencia para Lugares |
| --- | --- | --- |
| Autorización | [authorization.ts](../../lib/authorization.ts), [authorization-sql.ts](../../lib/authorization-sql.ts), [auth.ts](../../lib/auth.ts) | Matriz con denegación por defecto; `admin` no implica `general`. Políticas nuevas se añaden allí; sesión en frontera, permisos/recurso revalidados al guardar. |
| Convocatoria organizativa y bloques | [0001_initial.sql](../../migrations/0001_initial.sql), [outing-creation.ts](../../lib/outing-creation.ts) | `requests` contiene solicitud de apoyo y datos comunes; `outings` contiene periodos, lugar textual, unidad y logística efectiva. No existe catálogo de lugares en las migraciones revisadas. |
| Lugar y datos comunes | [collection-fields.ts](../../lib/collection-fields.ts), [outing-editor.ts](../../lib/outing-editor.ts) | `location` es texto obligatorio, un campo común junto a título/unidad/requisitos/logística. `requests.outing_defaults` y `outings.outing_overrides` ya resuelven diferencias por bloque. |
| Series automáticas y manuales | [outing-series.ts](../../lib/outing-series.ts), [actions/series.ts](../../app/actions/series.ts) | La serie automática comparte `request_id`; la manual agrupa salidas mediante `outing_collections` y sus miembros. La colección manual no es un lugar ni otro propietario de valores comunes. |
| Creación/edición y concurrencia | [actions/outings.ts](../../app/actions/outings.ts), [outing-editor.ts](../../lib/outing-editor.ts), [outing-series.ts](../../lib/outing-series.ts) | Editor bloquea request → outing y comprueba versiones; cambios comunes bloquean request y bloques ordenados y requieren permiso sobre todos. Conservar este contrato y no actualizar bloques cerrados fuera de las reglas actuales. |
| Logística | [outing-logistics.ts](../../lib/outing-logistics.ts), [outing-brief.ts](../../lib/outing-brief.ts), [PDP](../../app/convocatorias/[id]/page.tsx) | Transporte, alimentación y hospedaje son hoy datos del bloque; logística genérica es otro texto. Capacidad de instalaciones no equivale a cupo de inscripción. |
| Fotos/galería | [outing-photo-gallery.ts](../../lib/outing-photo-gallery.ts), [outing-inheritance.ts](../../lib/outing-inheritance.ts), [outing-photo-limits.ts](../../lib/outing-photo-limits.ts) | Galería actual proviene de fotos de salidas autorizadas por unidad. Originales ya pueden compartirse; derivados se copian a fotos comunes/bloques. Límite actual: seis por convocatoria. |
| Carga/compensación | [photo-upload-workflow.ts](../../lib/photo-upload-workflow.ts), [0002](../../migrations/0002_photo_upload_lifecycle.sql), [handler de fotos](../../app/api/fotos/[id]/route.ts) | Autorizar antes de bytes, IO Graph fuera de locks, confirmación corta con revalidación. La compensación y fencing actuales no conocen referencias futuras de Lugares. El handler de fotos ya separa metadatos/autorización de bytes: no tratar esa mejora como pendiente. |
| Contactos | `requests.contact` y `outing_reports.host` en [0001](../../migrations/0001_initial.sql); búsqueda de módulos/rutas/esquemas | Son textos con funciones distintas; no se encontró módulo maestro de funcionarios/contactos en el código revisado. No pueden convertirse por nombre en contactos estructurados. |
| Resultados/formularios | [form-result.ts](../../lib/form-result.ts), [feedback](../../app/form-feedback/form-feedback.tsx), ActionModal, CoordinationModal, RowActionPanel y PhotoDialog | Ya existen contratos, resumen, errores, revelado/foco, pending y conservación de datos. `checkedFormResult` valida feedback/destino pero no conserva payloads especializados como id/version. |
| Menú y contexto | [layout](../../app/coordinacion/layout.tsx), [coordination-nav.tsx](../../app/coordinacion/coordination-nav.tsx), [navigation-context.ts](../../lib/navigation-context.ts) | El menú usa flags y los retornos tienen rutas/criterios/anclas permitidos explícitamente. Lugares todavía no está en esas listas: enlazar la UI sin ampliar el contrato no garantiza restauración. |
| Migraciones | [schema-migrations.mjs](../../lib/schema-migrations.mjs), [guía](../migraciones-numeradas.md) | Fuente única `migrations/*.sql`, checksum y bloqueo. No hay que recrear `schema.sql`, modificar migraciones aplicadas o ejecutar transformaciones de datos por instalar este módulo. |

Las cifras y pendientes de documentos de refactorización anteriores son antecedentes; no se usaron como comprobación actual de tests, permisos efectivos o esquema desplegado. La inspección del checkout no acredita el estado de Neon, Entra o SharePoint.

## 3. Modelo de lugar y jerarquía

### 3.1 Identidad, tipo y pertenencia

Propuesta inicial: una tabla `places` con relación de adyacencia `parent_id` opcional a sí misma. Un lugar tiene **cero o un superior directo** y cero o varios hijos. No se impone un número de niveles funcional ni se introduce pertenencia múltiple, cierre transitivo o GIS completo sin necesidad.

Ejemplo conceptual proporcionado por el usuario, no un inventario oficial verificado ni datos para seed:

```text
Área de Conservación Guanacaste (ACG)
├── Parque Nacional Rincón de la Vieja
│   └── Sector Pailas
└── Reserva Bahía Junquillal
```

Área de conservación puede representar un ámbito territorial administrativo, no necesariamente un punto físico. No exigir coordenadas a cada nivel. SINAC o ASVO como institución responsable no se crean automáticamente como lugares superiores. `parent_id` representa pertenencia del catálogo, no propiedad institucional, unidad de coordinación ni autorización.

Tipos iniciales propuestos, con códigos estables independientes de la etiqueta: área de conservación, ASP, sector, estación/proyecto, centro educativo, sitio comunitario y otro. No inferir tipo de nombre; no exigir cadenas rígidas de tipos. Un centro educativo independiente es válido. La incorporación de otros tipos se revisa, sin convertirla en un nuevo gestor de catálogos genérico. Ningún lugar real se crea por la migración de esquema.

UUID estable por entidad; renombrar, mover o desactivar no cambia el UUID. Nombre y tipo **no son claves globales de identidad**. Nombres iguales en ramas distintas son válidos. Advertir coincidencias por nombre normalizado dentro de un superior es ayuda, no fusión ni prohibición absoluta; revisar la ficha existente o confirmar que son sitios diferentes. Los nombres alternativos pertenecen a la misma ficha y no generan otra entidad. No enlazar por similitud registros antiguos.

### 3.2 Campos propuestos de `places`

| Grupo | Campos / reglas de propuesta |
| --- | --- |
| Identidad | `id` UUID, `name` requerido, `kind` de catálogo, `parent_id` nullable; nombre corto/alternativos opcionales. `CHECK parent_id <> id`, FK restrictiva y validación recursiva para ciclos indirectos. |
| Ficha | Descripción y ficha técnica en texto plano; notas internas separadas. Datos desconocidos nullable; no inventar contenido para cumplir el formulario. Organización responsable opcional como referencia descriptiva, sin crear un módulo de instituciones. |
| Ubicación | Provincia/cantón/distrito, dirección y un punto de referencia opcionales. Latitud/longitud deben venir juntas, ser finitas y estar en [-90,90]/[-180,180]. Cero es coordenada válida, no desconocido. No geocodificar, completar por padre ni llamar mapas automáticamente. |
| Logística propia | Acceso, transporte habitual, alimentación, hospedaje, recomendaciones/equipo. Textos separados y desconocidos null. No usar valores por defecto para declarar agua, cocina, alojamiento o accesibilidad. |
| Visibilidad de datos | Notas internas siempre internas. Los campos elegibles para copiar se proyectan mediante allowlist por audiencia; no exponer un JSON completo con una bandera que el cliente pueda ignorar. Definición pública detallada pendiente D02. |
| Ciclo de vida | `active` boolean explícito; propuesta de alta activa mostrada en formulario y validada, nunca derivada de la presencia de hijos/fotos. No endpoint de borrado físico. |
| Concurrencia/procedencia | `version` entera creciente, autor y fechas técnicas de creación/actualización, referencia de origen de datos si se conoce y fecha de última verificación opcional. Fecha técnica no equivale a verificación. |
| Creación repetida | Intención UUID de creación mantenida mientras se reintenta el mismo formulario, actor y huella del payload inicial; unicidad `(created_by, creation_intent_id)` como solución acotada propuesta. Nunca usar nombre como deduplicación. |

Propuestas de límites para validación uniforme en implementación: nombre 240, alias individual 240, descripción/ficha/notas/logística 5000 caracteres por campo; no truncar. El `location` efectivo actual admite 240: ofrecer etiqueta corta revisable si el nombre/ruta exceden ese límite, no recortar la ruta silenciosamente. Límites compartidos en un módulo puro y pruebas de frontera; estos valores son técnicos propuestos, no cambios de datos ejecutados.

Índices mínimos propuestos: PK, padre y orden estable para listados; índice de intención de creación. Búsqueda/índices por tipo/estado según consulta y medición local, sin instalar extensiones o una arquitectura de búsqueda externa por anticipado.

### 3.3 Historial propio, sin reestructurar auditoría global

Propuesta: `place_changes` específica del módulo, con lugar, operación, actor, versión anterior/nueva, instante técnico y diferencia mínima por campo. Antes/después solo donde sea necesario explicar la operación; no copiar toda la ficha o datos personales indiscriminadamente. Inserción atómica con la mutación y el evento existente de `audit` cuyo target es el UUID del lugar. Su consulta requiere gestión de Lugares.

No reconstruir la ficha desde eventos, no introducir event sourcing ni transformar auditoría antigua. Retención queda como decisión institucional separada; no programar borrados automáticos. Si la implementación demuestra que la auditoría existente cubre la evidencia requerida sin analizar mensajes, puede justificar una alternativa menor antes de crear una tabla redundante.

### 3.4 Fotos y contactos: relaciones posteriores

`place_photos` futura: relación específica con el lugar, ID estable, posición/portada, descripción/crédito/autorización y referencias al original/derivados con el mecanismo vigente. Fotos retiradas/desactivadas deben seguir contando como referencias protectoras cuando corresponda; un FK no basta para proteger Graph. No normalizar todos los derivados existentes como requisito de Lugares. El límite de galería propia se decide en D03; el de convocatoria sigue siendo seis.

`place_contacts` es **solo una relación conceptual condicionada** a un módulo maestro de contactos real: lugar, contacto estable, función, principal/alternativo, vigencia y procedencia. Ninguna tabla FK ficticia, JSON libre usado como padrón alternativo, pantalla aparentemente funcional o alta automática de funcionarios en las etapas base. Asociación no concede permiso de editar la ficha maestra. `requests.contact` no es necesariamente un funcionario y `outing_reports.host` describe a la persona de aquella actividad; conservar ambos textos.

## 4. Permisos propuestos

Los nombres siguientes son nuevas operaciones de aplicación **por implementar**, no grants actuales ni cambios de Entra/Graph/PostgreSQL. Roles acumulados siguen la unión de concesiones; admin+general puede actuar por general, no por ser admin.

| Operación | General | Admin solo | Unidad sola | Público/70 por enlace | Recurso y proyección |
| --- | --- | --- | --- | --- | --- |
| `places.read` catálogo/ficha/historial | Sí | No | No | No | Catálogo interno completo autorizado, incluido inactivo. |
| `places.create`, `places.update`, `places.move`, `places.set-status` | Sí | No | No | No | Lugar/superior existente, versión, cadena y auditoría. |
| `places.photos.manage` futura | Sí | No | No | No | Permiso específico, no sustituirlo por photos.manage de una unidad. |
| `places.contacts.manage` futura | Sí | No | No | No | Solo asociación y con módulo de contactos disponible; ficha maestra mantiene su permiso. |
| `places.select` / consulta de datos copiables — propuesta D01 | Sí, con contexto de convocatoria autorizado | No | Solo en creación/edición ya autorizada de su unidad | No | Lugares elegibles, ID/nombre/ruta/tipo y campos expresamente copiables; sin ficha interna/historial/contactos. |
| Leer copia de lugar en una convocatoria/salida | Por permisos actuales del recurso | Solo donde ya pueda consultar | Unidad autorizada de la salida | Según capacidades/visibilidad actuales | Snapshot y DTO de esa convocatoria; no acceso al catálogo maestro. |

`places.select` no se satisface con un rol genérico aislado: el servicio debe autorizar `outings.create` con unidad válida o `outings.manage` sobre la salida cargada, o todos los bloques cuando sean datos comunes. El contexto se reconstruye en servidor; IDs/unidad/grants enviados por formulario no prueban acceso. Los lugares no se asignan a una unidad operativa para fabricar ese control. No hay acceso entre unidades a otras convocatorias por seleccionar el mismo sitio.

Sesión en `app/actions/places.ts` y páginas; políticas puras en `lib/authorization.ts`, no un segundo sistema de auth. Relectura de grants en la transacción sensible. Menú condicionado por permiso no reemplaza checks de cada página, consulta, Server Action, bytes de foto y copia hacia una convocatoria. Denegación de foto no entrega bytes; no inicializar proveedores ni recuperar archivos antes de autorizar.

## 5. Invariantes y ciclo de vida

- Superior existente o null; sin autorreferencia, sin ciclos directos/indirectos. Recorridos con visitados y detección de corrupción; no truncar una cadena para ocultar un ciclo.
- Tipo, nombre, identidad y jerarquía son conceptos independientes. No deducir permisos, unidades, funcionarios, modalidad, estado de salida, cupo o cobertura de póliza.
- **Elegibilidad** para una asociación nueva: activo propio **y todos sus ancestros activos**. Se calcula en consulta y se revalida al confirmar. No almacenar una copia de esa condición como estado permanente en cada hijo.
- Desactivar un nodo no elimina ni cambia `active` de hijos, fotos, vínculos o snapshots. Mostrar antes el número de descendientes que perderán elegibilidad y confirmar el efecto. Lugares de otras ramas siguen operativos.
- Reactivar exige verificar la cadena completa; propuesta: rechazar activación bajo ancestro inactivo y explicar cuál debe activarse o cambiar de superior. Reactivar un superior puede recuperar elegibilidad de descendientes que ya eran activos; mostrar ese efecto, sin poner activos a los que están individualmente inactivos.
- Reubicar conserva ID, datos propios e historia; comprobar ciclo y cadena nueva. Propuesta: permitir un superior inactivo solo a general con confirmación explícita de la pérdida de elegibilidad, sin alterar el estado propio. La creación activa bajo una cadena inactiva requiere corregir el superior o crear explícitamente inactivo, no quedar activa de manera engañosa. Ver D04.
- Lugares referenciados inactivos siguen consultables por quien tenga permiso al recurso y por general. No se exige reactivar/cambiar lugar para corregir un campo no relacionado de una convocatoria anterior. No hay borrado físico desde UI.
- Cada mutación real incrementa versión. No-op validado no vuelve a auditar ni incrementa versión; no ampliar FormResult por anticipado para inventar una máquina genérica de resultados.
- Reintentar creación con mismo actor/intención/payload devuelve la identidad/destino ya confirmados; payload distinto con esa intención es conflicto, no otra creación ni sobrescritura. Un intento nuevo representa otra creación intencional. Otras mutaciones usan versión y no prometen idempotencia durable global.

## 6. Tres niveles y snapshots

### 6.1 Fuente de verdad y modelo de vínculo recomendado

```mermaid
flowchart TD
  P[places: ficha vigente] -->|parent_id opcional| P
  R[requests: datos comunes] -->|vínculo opcional + copia versionada| P
  O[outings: salida / bloque] -->|request_id| R
  O -->|vínculo efectivo + copia propia| P
  C[outing_collections: agrupación manual] -->|miembros| O
  P -.-> F[place_photos: etapa futura]
  P -.-> T[asociación a contactos: condicionada]
```

La FK da identidad; el snapshot da lo que se aprobó para aquella convocatoria. No renderizar la historia a partir del nombre/ruta/logística **actuales** de `places` mediante un JOIN como única fuente.

Propuesta de columnas aditivas en una etapa posterior:

- `requests.place_id` nullable + `requests.place_snapshot` nullable: asociación y copia comunes.
- `outings.place_id` nullable + `outings.place_snapshot` nullable: asociación y copia **efectivas** de cada bloque, materializadas cuando hereda, como ya sucede con textos/fotos. Conservar `outings.location` y `outing_defaults.location` como valores de presentación compatibles.
- FK restrictiva, no cascada de borrado; todo registro previo queda con columnas null. No backfill por nombre, clasificación o proximidad. No crear vínculos desde el lote histórico.

Snapshot versionado de forma acotada, JSON validado en servidor, con: versión de formato; lugar ID, versión y nombre de origen; ruta completa de IDs/nombres/versiones al seleccionar; etiqueta aprobada; campos efectivamente incorporados y su procedencia por campo; versión de lugar/superior fuente; actor y momento técnico de la incorporación. Nunca almacenar respuestas completas de Graph, tokens o toda la ficha interna. Foto/contacto se incorporan solo cuando existan sus etapas y política de visibilidad; sus referencias no son permiso de acceso.

El snapshot del lugar dentro de una convocatoria cambia **solo por una operación explícita sobre esa convocatoria**, autorizada, versionada y auditada. No es una sincronización permanente. La última versión de catálogo no es la fuente de verdad de una salida ya guardada. El historial de la convocatoria conserva la procedencia anterior al revisar una copia.

### 6.2 Compatibilidad con herencia existente

Reutilizar `location` como grupo coherente de asociación: lugar ID + snapshot de identidad/ruta/etiqueta + texto `location`. En datos comunes, también `outing_defaults.location`. No añadir un override paralelo `place` que pueda contradecir `location`.

- Individual: edición directa. Cambiar lugar guarda el conjunto de forma atómica; no mostrar Personalizar este bloque.
- Bloque heredado: grupo location sigue los datos comunes conforme al sistema actual.
- Bloque personalizado: `outing_overrides` contiene `location`; guarda su propio conjunto y no cambia al actualizar el común.
- Editar solo una etiqueta exige elegir explícitamente conservar el vínculo como etiqueta personalizada o desvincular. Nunca dejar un ID apuntando a otro lugar por una sustitución textual silenciosa.
- Desvincular conserva el texto que la persona apruebe; registra origen anterior en auditoría/procedencia y deja asociación activa null. No presenta datos desvinculados como si todavía fueran la ficha vigente.
- Volver a datos comunes copia el conjunto común confirmado, respetando permisos y versión. No hace un fetch implícito del catálogo vivo.
- Cambios comunes conservan el contrato existente de selección de campos, confirmación y conjunto de bloques/estados/versiones; los bloques personalizados o cerrados no se sobrescriben por agregar Lugares. No prometer selección arbitraria de bloques si el formulario actual no la ofrece: la etapa deberá mostrar exactamente el alcance que va a tocar.
- Crear/vincular un bloque o copiar uno existente conserva las semánticas actuales; seleccionar un lugar no crea una nueva serie ni una colección manual.

Logística permanece por bloque en el modelo actual. Los snapshots guardan procedencia de transporte/alimentación/hospedaje **copiados a esos campos**, sin convertirlos incidentalmente en campos comunes ni inventar un nuevo override. Si se propone un editor común de logística entre bloques, es otro alcance que exige contrato explícito; en esta primera versión se copia a los bloques que el flujo permita seleccionar de forma verificable o se edita cada bloque.

### 6.3 Reutilización y actualización explícita

Propuesta de interacción:

1. Elegir un lugar elegible. Se identifica el nivel exacto y se muestra nombre/ruta; no cambiar título, unidad, estado, fechas o cupo.
2. Ofrecer información copiable del lugar y, por opción expresa, de sus superiores. Cada campo muestra actual, propuesto, fuente y versión. No concatenar todos los ancestros ni usar el más cercano como fallback automático.
3. Elegir campo/fuente. La omisión no altera el valor actual; desconocido no borra nada. Borrado intencional es una opción distinta y confirmada, no una celda vacía ambigua.
4. Advertir qué valores aparecerán en Información para voluntariado o Logística. Notas internas no son elegibles para esos destinos.
5. Confirmar y revalidar todas las fuentes seleccionadas, ruta, elegibilidad, permisos y versiones de destino. Si cambiaron, conflicto general y formulario conservado para revisar una nueva propuesta. Nunca aplicar automáticamente la ficha más reciente.

Para comparar más adelante: «Revisar información del lugar» vuelve a mostrar diferencias y alcance; no ejecuta notificaciones, tareas de sincronización o actualización masiva al editar `places`.

Ejemplos de separación: alojamiento habitual no confirma disponibilidad para una fecha; capacidad de hospedaje no modifica cupo; ruta habitual no determina encuentro/hora; espacios de transporte siguen siendo ofertas de participantes; requisitos del sitio no acreditan póliza. No agregar un nuevo campo operativo de equipo sin destino aprobado: puede mantenerse como recomendación del lugar hasta definir su presentación.

## 7. Audiencias, fotos y funcionarios

### 7.1 Lectura por audiencia

| Audiencia | Fuente/proyección propuesta | Nunca por defecto |
| --- | --- | --- |
| General en catálogo | Ficha, versiones, estado y notas de gestión autorizadas | Secretos o respuestas completas de proveedores. |
| Gestor autorizado de convocatoria — D01 | Identidad/ruta/tipo y campos explícitamente reutilizables para su destino | Historial, notas internas, fichas maestras/contactos completos, otras salidas. |
| Portal público | Texto y derivados de fotos aprobados **en la convocatoria**, bajo visibilidad/capacidades vigentes | DTO del catálogo, notas internas, coordenadas/accesos restringidos o teléfono de funcionario por mera asociación. |
| Participante/70 con acceso vigente | Snapshot operativo de esa salida y contactos mínimos autorizados para ese rol | Catálogo entero, contactos superiores automáticos o notas administrativas. |

Separar consultas/DTOs en servidor. No ocultar datos privados con CSS ni enviarlos en props/JSON para decidir después en el cliente. Escapar texto, no interpretar HTML arbitrario, validar URLs permitidas si se ofrecen enlaces y no hacer fetch de direcciones recibidas. No introducir nuevos cachés públicos por Lugares.

### 7.2 Fotos

Extender el flujo real `withPhotoUploads` con ámbito de lugar y permiso `places.photos.manage`; no copiarlo ni iniciar Graph dentro de una transacción. Seleccionar de galería no implica volver a cargar el original. Fotos del superior se muestran como opción con procedencia, no se asignan por ubicación.

Las fotos escogidas para convocatoria pasan a las relaciones actuales `request_outing_photos`/`outing_photos`, conservando crédito/alt/autorización aprobados por contexto. Cambiar portada/metadata/galería del lugar no cambia esas copias. No servir originales privados desde una URL de catálogo; los derivados de la convocatoria mantienen su endpoint y controles actuales. Una imagen autorizada para uso no hace pública toda la ficha del lugar.

Antes de habilitar nuevas referencias, la etapa de fotos debe ampliar **tanto** la comprobación del limpiador **como** el fencing/trigger de nuevas referencias para incluir `place_photos` y cualquier snapshot que retenga un original sin relación operativa vigente. Retirar posición o desactivar un lugar no elimina una referencia protectora. La FK local no protege por sí sola un archivo remoto. No reutilizar `photos.manage` de unidad para permitir edición de la galería maestra.

### 7.3 Funcionarios/contactos

El módulo maestro no está implementado en el código inspeccionado. Se pospone la relación estructurada; conservar los textos actuales. Cuando exista, asociación muchos-a-muchos con función/vigencia/principal alternativo. Resolver principal con reglas explícitas, no con el primer registro ordenado.

Contactos de superiores pueden ofrecerse identificados, nunca heredarse/publicarse automáticamente. Para la salida se conserva el contacto efectivo y datos mínimos autorizados/versionados de aquella ocasión; no se reescribe al cambiar el funcionario. Permiso para asociar no concede permiso para corregir su ficha. Consentimiento de difusión y retención son decisiones separadas; ningún correo de verificación o invitación se envía por asociar.

## 8. Contratos de operaciones y fronteras

Nombres propuestos de módulos concretos, no archivos creados en esta etapa:

| Responsabilidad futura | Ubicación propuesta / reutilización |
| --- | --- |
| Reglas/validación puras | `lib/place-validation.ts`, `lib/place-hierarchy.ts`; entradas explícitas, sin sesión/DB. |
| Consultas mínimas | `lib/place-queries.ts`; catálogo, ficha, búsqueda de superior y selector con DTO distintos y orden estable. |
| Casos de uso | `lib/place-management.ts`; principal/contexto y DB/transacción explícitos; sin páginas/Graph dentro. |
| Acción de servidor | `app/actions/places.ts`; autenticar, validar FormData, ejecutar caso, devolver resultado; refresh/contexto después de commit. |
| UI | `app/coordinacion/lugares/` y componentes específicos; contratos de feedback y navegación compartidos. |
| Integración de convocatoria | Extensión acotada de creación/editor/series, sin un repositorio genérico ni otra capa de herencia. |

Contrato serializable propuesto para la etapa 2 (pseudotipos de diseño, no código añadido):

```ts
type PlaceKind = 'conservation_area' | 'protected_area' | 'sector'
  | 'station_project' | 'education_site' | 'community_site' | 'other';
type PlaceVersion = string; // entero positivo decimal, validado en servidor

type PlaceSelectionItem = {
  id: string; name: string; kind: PlaceKind;
  path: { id: string; name: string }[];
  selectionVersion: string; // token de dependencias, no credencial
};
type PlaceCreateCommand = {
  creationIntent: string; // UUID de este intento de alta
  parentId: string | null; active: boolean;
  expectedChainVersion: string | null; // null solo si no hay superior
  values: PlaceOwnFields; // campos propios definidos en sección 3.2
};
type PlaceEditCommand = {
  id: string; expectedVersion: PlaceVersion;
  values: PlaceOwnFields;
};
type PlaceMoveCommand = {
  id: string; expectedVersion: PlaceVersion;
  parentId: string | null; expectedChainVersion: string;
  confirmEligibilityImpact: boolean;
};
type PlaceStatusCommand = {
  id: string; expectedVersion: PlaceVersion; active: boolean;
  expectedChainVersion: string; confirmEligibilityImpact: boolean;
};
```

`PlaceOwnFields` se limitará a los campos propios de la ficha, con datos opcionales nullable, alias como lista acotada y coordenadas como números finitos o null; no incluye parentId/active, grants, autor, fechas técnicas, snapshots, contactos/fotos futuros ni ID/version modificables. El alta declara parentId/active aparte; editar ficha no puede cambiar esos dos campos por una propiedad oculta. Crear valida el padre; editar un campo ordinario no reubica por ocultar parentId dentro de otro payload. La asignación inicial de padre/estado se valida en alta; cambios posteriores de jerarquía/estado usan sus comandos con previsualización de impacto. El detalle administrativo y el selector no comparten un DTO completo por comodidad.

`selectionVersion`/`expectedChainVersion` se emiten a partir de IDs, versiones y cadena relevante calculados en servidor y se comparan bajo bloqueo; no usar el token recibido como prueba de permisos o valores. Incluye dependencias y efecto que se revisó, no un nonce de autorización reutilizable. Para copiar campos desde superiores se exige el token de cada fuente efectivamente seleccionada. Ningún tipo de solicitud permite editar personas, pólizas, estados/cupos de salidas o datos de otra unidad.

Operaciones: crear, editar ficha, mover, activar/desactivar, consultar catálogo/ficha, buscar selección y preparar diferencias de copia. Fotos y contactos son fases posteriores. Consultas tienen DTOs tipados y fallos apropiados; no imponer FormResult a todo SELECT.

Mutaciones usan `FormResult<PlaceField, PayloadNecesario>` con `saved === true` como única confirmación, errores generales y varios mensajes por campo. Campos propuestos: nombre, tipo, superior, descripción/ficha, dirección/latitud/longitud, acceso/transporte/alimentación/hospedaje/equipo, estado y selección de fuentes. No incluir `id/version` opcionales de éxito si ningún consumidor los necesita; una creación puede devolver destino interno validado.

`checkedFormResult` no preserva payloads especializados: si un consumidor necesita obligatoriamente id/version, validar ese payload con un guard acotado y conservar el resultado tipado, sin casts amplios ni otro ejecutor genérico. Un destino debe ser interno autorizado. Respuesta vacía, contradictoria o rechazo no cierra, limpia, refresca, navega ni muestra éxito. Una respuesta fallida después de commit no demuestra ausencia de efectos; conservar intención para recuperar el resultado de creación, no reenviar a ciegas con otra intención.

| Situación | Presentación |
| --- | --- |
| Nombre vacío, coordenadas fuera de rango o incompletas | Errores de ambos campos independientes según corresponda. |
| Superior inexistente, propio o descendiente confirmado | Error junto a superior; no renombrar ni mover automáticamente. |
| Sesión/permiso insuficiente, versión obsoleta o cadena cambió | Error general; conservar formulario y selección para revisar. |
| Inactivación con descendientes/efecto no confirmado | Confirmación explícita del alcance antes de comando; no error artificial de nombre. |
| Posible duplicado por nombre | Advertencia revisable, sin fusión ni alta secundaria automática. |
| Archivo/alt/crédito/autorización inválidos | Feedback por fotografía conservando archivo, en su etapa. |

Validación cliente ayuda después del primer intento; servidor es autoridad. Resumen navegable y campos ligados con ARIA/IDs únicos, revelado antes de foco, corrección independiente y conservación de errores generales junto con los de campo. `inFlight/pending/finally` y bloqueo de controles sensibles conservan semántica, no sustituyen concurrencia/idempotencia en servidor.

## 9. Transacciones y concurrencia recomendadas

### 9.1 Serialización de jerarquía

Usar un bloqueo asesor **transaccional** del catálogo con nombre lógico documentado `LUGARES_CATALOG`; la clave numérica se elegirá y contrastará con las claves existentes en la etapa 2. Propuesta simple para este catálogo de escritura ocasional: modo exclusivo para toda mutación de Lugares; modo compartido al confirmar una selección/copia desde el catálogo. No almacenar un bloqueo durante interacción humana, preparación de bytes o llamadas externas.

Dentro de la transacción, reconstruir ancestros desde DB, comprobar parent/ciclo/elegibilidad y versiones vigentes. Dos movimientos simultáneos A→B / B→A se serializan; el segundo vuelve a comprobar y falla, no confía en un preflight anterior. FK + CHECK solo evitan huérfanos/autorreferencia, no ciclos largos.

Este protocolo coordina los comandos cooperantes de la aplicación. No promete impedir toda escritura SQL manual que omita el servicio/bloqueo; privilegios de runtime y un eventual guard de DB exigen otra revisión, no cambios de roles reales aquí. Una corrupción existente se diagnostica y bloquea ese recorrido, sin reparación automática.

### 9.2 Orden de adquisición para implementación/verificación

Propuesta que debe probarse frente a los consumidores reales antes de darla por segura:

1. Autenticar y revalidar concesiones necesarias; conservar `FOR SHARE` si el patrón de la operación lo requiere. No transportar privilegios desde el cliente.
2. Si se toca el catálogo, obtener el asesor exclusivo; si se confirma un vínculo/copia de lugar, el compartido **antes de entrar al tramo que bloquea requests/outings**. Las operaciones de convocatoria sin datos de catálogo mantienen sus bloqueos existentes.
3. En creación/edición común, mantener `requests` → `outings` ordenados por ID; comprobar versiones, estados y alcance actuales. En comando de catálogo no bloquear requests/outings ni recorrer convocatorias para reescribirlas.
4. Revalidar cadenas/fuentes de lugar bajo el asesor; si hacen falta locks de filas, orden estable por ID y modo adecuado. Comparar el token de dependencia preparado con IDs/versiones de **todos** los ancestros/fuentes usados. Cambiar un superior puede afectar un descendiente aunque su versión propia no cambie.
5. Guardar cambios/snapshots/procedencia y auditoría en la misma transacción corta. Resultados de intención confirmados también quedan atómicos cuando se implemente deduplicación de creación.
6. Después de commit: revalidar páginas y emitir confirmación/contexto según contrato. Gestión de catálogo no crea mensajes ni procesa cola. La integración no añade notificaciones nuevas; conserva las existentes de las operaciones originales.

No adquirir el asesor exclusivo después de bloquear una salida para luego intentar actualizar lugares: la edición de una convocatoria no cambia el catálogo. Los nuevos servicios deben recibir la transacción en lugar de abrir otra anidada arbitrariamente. No reservar un asesor en una transacción y realizar la comprobación crítica en otra creyendo conservarlo.

### 9.3 Cuando hay fotos

Prevalidación/autorización con metadatos → Sharp/carga externa fuera de locks → confirmación corta con versión/asesor/locks de destino → ledger y referencias protegidas. Mantener el protocolo actual de `photo_upload_items`, concesión, relectura y fencing; revisar su orden de locks con las nuevas referencias. La compensación no toma locks de la jerarquía para actualizar convocatorias. La seguridad final debe demostrarse en integración con Graph simulado, no se afirma por este diagrama.

## 10. UX desktop y celular propuesta

- Opción **Lugares** visible a general, dentro del portal de Coordinación. `showPlaces` derivado de política en servidor, no de un flag enviado por cliente. Admin solo no ve ni accede a la gestión.
- Lista buscable con nombre, tipo, ruta, estado propio y elegibilidad. No descargar el árbol completo para buscar. Propuesta inicial: consulta paginada en servidor de 25 resultados con desempate por ID; es una lista nueva, no paginar otras incidentalmente. Validar/manejar última página si cambia el conjunto.
- Vista jerárquica auxiliar con carga por nivel para explorar, nombres accesibles y controles de expansión. El listado con ruta cubre selección y lectores sin exigir un widget ARIA tree complejo. Sin profundidad funcional fija; plegar rutas largas conservando una forma accesible de leerlas completas.
- Superior: buscador que distingue homónimos por ruta, ofrece Sin lugar superior y excluye propio/descendientes por ayuda UI; repetir validación en servidor. No navegación o alta en otro módulo para seleccionar un simple padre.
- Ficha con secciones: Identificación y jerarquía, Descripción/ficha técnica, Ubicación, Logística; Fotos y contactos solo cuando sean reales. Formularios largos reutilizan espacio de secciones vigente, no un modal gigante obligatorio. Ediciones acotadas, mover y estado pueden usar ActionModal/CoordinationModal.
- Verde principal, blanco secundario y X sutil; rojo reservado para consecuencias destructivas reales, no usarlo para todo estado inactivo. Amarillo solo en advertencias justificadas. Tablas desktop/listas compactas móvil, Gestionar compacto desktop y panel inferior móvil; filtros móviles en modal con etiquetas sutiles.
- Durante guardado: bloquear operación duplicada, cambios que alteren la intención y cierre/descarte; recuperar tras error. Mantener datos, archivos, fuente/superior, sección activa y foco. Antes de descartar, aplicar el patrón vigente de cambios sin guardar.

Navegación propuesta: `/coordinacion/lugares`, `/coordinacion/lugares/[uuid]`; edición mantiene el detalle/contexto. Criterios de lista: búsqueda, tipo, estado, superior y página. Extender allowlists de destino/criterios/anclas, etiquetas, reset de lista y pruebas; ancla nueva `lugar-UUID`, no reutilizar `salida-UUID`. Enlace «Volver a lugares» y ficha → superior → regreso a ficha conservan procedencia cuando exista, con fallback normal en entrada directa.

El límite de ocho marcos/30 minutos del contexto existente se conserva aunque el árbol tenga más niveles; superar ese límite usa navegación habitual, no se impone un límite al catálogo. No persistir fichas, coordenadas internas, datos de contactos, formularios o búsquedas libres; búsquedas en URL siguen su contrato y el contexto con búsqueda permanece en memoria. Error tiene prioridad sobre restaurar posición; Atrás/Adelante no se intercepta.

## 11. Etapas de esquema e implementación, todavía no ejecutadas

| Etapa | Alcance mínimo | Preparación/migración futura | Puerta de salida |
| --- | --- | --- | --- |
| 1 actual | Diseño/contrato documental | Ninguna | Correspondencia estática y decisiones pendientes claras. |
| 2 base | Places, jerarquía, validación, políticas, consultas/casos, historial/intención según necesidad comprobada | Nueva migración aditiva numerada de `places` y evidencia mínima; sin lugares/grants/personas/fotos reales. | Base vacía/evolución local, concurrencia y permisos probados. |
| 3 gestión | Menú/lista/ficha/formularios/estado/movimiento/contexto | Solo si se demuestra un campo faltante necesario; no adelantar otras tablas. | Consumidores reales y CUA desktop/móvil, fallos/datos conservados. |
| 4 convocatorias | Relaciones opcionales y snapshots de lugar; grupo location coherente | Nueva migración de columnas/FK en requests/outings; registros existentes null, sin vinculación automática. | Creación/edición/series/texto libre preservados, snapshots congelados y permisos. |
| 5 logística | Incorporación y revisión explícita de campos/procedencia por bloque | Evolución del formato solo cuando sea necesaria; no cambiar logísticas a comunes accidentalmente. | No sobrescrituras implícitas, datos públicos/internos y conflictos probados. |
| 6 fotos | Galería de lugar, selección, protección de referencias | Migración de relaciones/fencing y actualización coherente del compensador antes de habilitar la UI. | Carga/timeout/compensación simulados, originales compartidos protegidos. |
| 7 contactos | Asociación a un módulo maestro existente | Solo si existe esa dependencia y su matriz; de lo contrario informe de dependencia, sin tablas de relleno. | Integridad, permiso de asociación vs edición, privacidad/snapshot o pendiente explícito. |
| 8 auditoría | Regresiones, evidencia y límites | Ninguna publicación automática ni migración real. | Informes/README/TODO coherentes; pendientes no completados por diseño. |

Numeración se determina del repositorio al implementar; no reservar ahora 0006 ni alterar 0001–0005. Un cambio anterior ya aplicado sigue inmutable. Preparación no hace seeds de ejemplo, comunicaciones, enlaces ni consultas a fuentes históricas. Pruebas solo PostgreSQL local desechable con destino comprobado y datos ficticios; nunca la base local persistente, Neon o el lote real. No se promete `down` destructivo automático; recuperación futura separada.

## 12. Criterios de aceptación para las fases siguientes

Estas son **pruebas exigidas, no ejecutadas en esta etapa documental**:

| ID | Caso | Resultado requerido / evidencia futura |
| --- | --- | --- |
| L01 | Padre null, varios niveles y ramas | IDs/rutas correctos; cada nodo seleccionable; tipos flexibles. Unitaria + integración. |
| L02 | Nombre igual en dos ramas o aliases | No fusión/clave por nombre; selección inequívoca por ID/ruta. |
| L03 | Padre inexistente, propio o descendiente | Feedback en superior; cero cambios/auditoría de éxito. |
| L04 | Movimientos simultáneos A→B y B→A, o cadena más larga | No ciclo confirmado; revalidación tras lock real, no un doble que omita concurrencia. |
| L05 | Desactivar/activar/mover superior | Elegibilidad calculada, estados de hijos intactos, otras ramas disponibles; efectos mostrados. |
| L06 | Editar salida antigua cuyo lugar ahora es inactivo | Campo no relacionado editable si las reglas actuales lo permiten; sin forzar otro lugar. |
| L07 | Llamada directa sin sesión, admin solo, unidad, general y combinación | Matriz exacta en query/action/ruta/foto; sin inicializar IO externo antes de permiso. |
| L08 | Selector por unidad y datos comunes de varias unidades | No acceso a destino ajeno ni campos internos; all-units conservado. |
| L09 | FormData malformado, varios campos y coordenadas parciales | Todos los errores independientes, sin truncamiento o ceros inventados. |
| L10 | Versión/grants/cadena cambiados entre vista y commit | Error general y conservación; no éxito falso o copia de versión no revisada. |
| L11 | Misma intención de alta repetida/concurrente y distinto payload | Misma entidad/resultado cuando corresponda, una auditoría; conflicto ante payload distinto. |
| L12 | Rollback y fallo tras commit | Auditoría atómica; resultado incierto no prueba ausencia de alta ni dispara nuevo intento ciego. |
| L13 | Renombrar/mover lugar después de usarlo | Snapshot/texto/ruta de convocatorias e informes anteriores permanecen. |
| L14 | Individual, bloque heredado/personalizado y serie manual | Edición directa individual; conjunto location coherente; colección no añade otra herencia. |
| L15 | Actualización común con overrides, bloques cerrados o nuevos | Alcance/versión/permisos actuales respetados; ninguna selección silenciosa adicional. |
| L16 | Copiar desde lugar/superior, desconocido y vacío intencional | Solo campos elegidos; procedencia por campo; no fallback/borrado implícito. |
| L17 | Logística habitual y condiciones concretas de la salida | No cupos ni disponibilidad de fechas inferidos; UI efectiva coherente en logística/PDP/70. |
| L18 | JSON/props/endpoint/caché públicos y enlace privado | Ninguna nota interna/contacto/restricción de acceso filtrada; DTO mínimo. |
| L19 | Fotos propias/superiores, cambio de portada y límite | Elección explícita, metadatos/autorización conservados; no modificar convocatorias previas. |
| L20 | Graph lento/timeout/rechazo y persistencia fallida | IO fuera de locks; revalidación, archivos conservados y recuperación conforme al ledger. |
| L21 | Original compartido/inactivo/histórico y limpieza concurrente | Ningún DELETE de original referenciado; guard y compensador incluyen nuevas relaciones. |
| L22 | Módulo de contactos ausente o permiso maestro insuficiente | Dependencia visible; sin padrón alternativo ni permiso implícito por asociar. |
| L23 | Filtros, contexto multinivel, fila desaparecida y página vacía | Misma base de navegación; errores antes de desplazamiento; fallback seguro. |
| L24 | Teclado, foco, hidden sections, pending/doble clic/descarte | Consumidor real desktop/móvil, ARIA y datos/archivos conservados; lector hablado separado. |
| L25 | Migración local vacía/evolución/repetición/fallo | Datos ficticios previos y checksums intactos, sin IO Graph/correo/transformaciones al preparar. |
| L26 | Inscripciones, cupos/espera, notificaciones e informe 70 previos | Mismos comportamientos; ampliar regresión solo donde cambien consumidores compartidos. |

## 13. Qué se reutiliza, extiende o crea

Reutilizar feedback/modal/panel/fotos, políticas, auditoría base, migraciones numeradas y contexto. Extender de forma compatible las operaciones y allowlists concretas, selector de lugar y grupo location en los consumidores necesarios. Crear reglas/consultas/casos de Lugares porque jerarquía/elegibilidad/versiones son nuevas invariantes; no forzar su almacenamiento en requests/units o el padrón de voluntariado.

No copiar snapshots de pruebas para hacer desaparecer consumidores, no retirar adaptadores publicados por este módulo, no reestructurar staff-actions u otros servicios por limpieza incidental. La integración futura con contactos no justifica crear ahora una plataforma genérica de recursos, proveedores o permisos.

## 14. Evidencia y límites de esta etapa

Comprobado mediante inspección estática: lugar textual actual; relación request/outing y colección manual diferenciadas; campos comunes y logística por bloque; locks/versiones/permisos actuales; pipeline y protecciones de fotos; contrato de feedback; menú y allowlists de navegación; ausencia de catálogo Lugares/contactos en los módulos/esquemas revisados. Los enlaces del inventario apuntan a archivos locales existentes.

No comprobado por esta etapa: esquema desplegado, datos reales, privilegios efectivos, funcionamiento de rutas futuras, SQL/migraciones nuevas, rendimiento de recursión/búsqueda, deadlocks del diseño, persistencia/idempotencia implementadas, CUA, lectores hablados, dispositivos físicos, otros motores, CI remota o seguridad integral. No se ejecutaron suites funcionales, tipos, lint o build porque no se cambió código. Se comprobó el runtime local sin conectar a servicios; esto no constituye una prueba del módulo. Las pruebas históricas existentes se localizaron como referencia, no se presentan como repetidas.

La verificación de entrega comprobó 29 enlaces locales, 26 criterios de aceptación documentados y huellas idénticas antes/después de 1604 archivos de app/lib/scripts/tests/migrations y configuraciones/AGENTS inventariados. Se comprobó Node 26.13.1/npm 11.7.0 y `git diff --check`, sin ejecutar pruebas del módulo. Las modificaciones de código de tareas anteriores permanecieron intactas. La verificación se limita a documentación y conservación de archivos. No se cargaron .env, no se abrieron clientes SQL o Graph y no se crearon fixtures, tablas, políticas o migraciones. Verificar los hashes no equivale a aprobar las propuestas de producto ni implementarlas.

## 15. Decisiones abiertas y riesgos concretos

| ID | Decisión/propuesta | Cuándo hace falta | Recomendación / condición segura |
| --- | --- | --- | --- |
| D01 | Consulta mínima del selector para Coordinación por unidad, sin acceso al catálogo de gestión | Antes de habilitar ese consumidor | Usar permiso existente del destino y proyección mínima de lugares elegibles; no otorgar gestión o lectura interna por unidad. Es propuesta, no permiso actual. |
| D02 | Campos copiables/públicos y contacto compartible con participantes/70 | Antes de fases 4–7 que expongan esos datos | Allowlist por audiencia, notas internas nunca copiables; no publicar coordenadas sensibles/contactos por herencia. Hasta definir, no exponer datos internos nuevos. |
| D03 | Tamaño de galería maestra y tipos/límites finales | Antes de la etapa específica | Reutilizar límites vigentes donde aplique; mantener máximo de seis por convocatoria. No cambiar el límite del portal por aceptar más fotos de un lugar. |
| D04 | Reubicación bajo un superior inactivo y forma de confirmar impacto | Antes de cerrar casos/UI de estado | Propuesta de sección 5 mantiene estados propios y exige confirmación; activar bajo ancestro inactivo se rechaza. No introducir una cascada destructiva. |
| D05 | Módulo maestro de funcionarios y permiso para su ficha | Antes de implementar asociaciones | Dependencia real del TODO; no duplicarlo en Lugares. Gestión de asociación por general no resuelve permisos del módulo futuro. |
| D06 | Retención de historial/procedencia/contactos y baja física excepcional | Institucional, antes de datos reales y cualquier eliminación | No borrado automático ni endpoint de destrucción. Solo datos mínimos necesarios y autorización separada para recuperación/retención. |

Riesgos principales de implementación: ciclos bajo concurrencia si se valida sin serializar; ID/snapshot/location incoherentes al propagar datos comunes; obtención de campo interno mediante selector sin DTO; referencias nuevas de fotos ignoradas por compensación; cambios de unidad/permisos inferidos del lugar; pérdida de compatibilidad de texto libre. Cada uno tiene criterio de aceptación arriba y se debe verificar en su etapa, no cerrar con este análisis.

Próximos tres pasos recomendados:

1. Resolver o aceptar expresamente las propuestas de producto que afecten permisos/visibilidad; conservar el resto como opciones técnicas reversibles del diseño.
2. Aplicar el prompt 2 únicamente a base local desechable para modelo, jerarquía, políticas y concurrencia; comprobar migraciones sin datos de catálogo reales.
3. Después de verificar esa base, implementar gestión UI y luego integración con convocatorias en sus etapas separadas. No habilitar publicación ni retomar la migración histórica al hacerlo.
