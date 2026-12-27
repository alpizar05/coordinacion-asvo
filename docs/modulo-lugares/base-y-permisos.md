# Lugares — modelo local, jerarquía y autorización (etapa 2)

Estado: **base implementada y verificada únicamente con PostgreSQL local desechable**. Al cerrar esta etapa no había pantallas, menú nuevo o Server Actions públicas de Lugares. La gestión UI posterior se documenta por separado en la [etapa 3](gestion-coordinacion.md); la integración escrita posterior se documenta en la [etapa 4](integracion-convocatorias.md). No se ejecutó la migración sobre la base local persistente, Neon/beta o producción. Sin publicación, cargas, mensajes ni proveedores reales.

La migración histórica sigue **PAUSADA**: no se abrió su lote, no se ejecutó su revisor/importador, no se modificaron sus marcas, fuentes o representación. Las unitarias existentes usan solo sus fixtures ficticios, no los CSV reales. Las pruebas de evolución de esquema conservan marcas históricas ficticias como regresión del ejecutor; no reanudan una migración de datos.

## 1. Implementación y alcance

| Archivo | Responsabilidad |
| --- | --- |
| [0006_places.sql](../../migrations/0006_places.sql) | Migración aditiva, siguiente número libre verificado en el repositorio. Crea `places` y `place_changes`; sin seeds ni cambios de unidades/grants/personas. |
| [place-types.ts](../../lib/place-types.ts) | Tipos/DTOs, siete tipos de lugar, campos propios, comandos, resultados de mutación y consultas. |
| [place-validation.ts](../../lib/place-validation.ts) | Validación pura en ejecución, campos independientes, coordenadas/fechas, versiones, comandos y separación de errores de metadata de campos editables. |
| [place-hierarchy.ts](../../lib/place-hierarchy.ts) | Cadena raíz→lugar, integridad, versión de dependencias y DTO mínimo del selector. |
| [place-store.ts](../../lib/place-store.ts) | SQL interno del dominio, relectura de grants, bloqueo, cadena, ficha y previsualización de impacto. Server-only, sin cliente/conexión al importar. |
| [place-management.ts](../../lib/place-management.ts) | Casos create/edit/move/status y auditoría transaccional; recibe DB y principal confiables. Server-only, sin sesión ni Graph en el servicio. |
| [place-queries.ts](../../lib/place-queries.ts) | Consultas autorizadas de catálogo, ficha, historial, impacto y selector contextual. Server-only. |
| [authorization.ts](../../lib/authorization.ts) | Operaciones `places.*` añadidas a la matriz central; reglas anteriores intactas. |

No se añadieron dependencias. Se ampliaron los inventarios estáticos de servicios/fronteras de servidor para cubrir los tres módulos nuevos con SQL/casos, sin modificar contratos o componentes existentes de formularios.

## 2. Modelo persistido y adaptación acotada del diseño

`places`: UUID estable, `name`, `kind`, `parent_id` opcional con FK restrictiva, `active` explícito, `version` bigint positiva, campos propios opcionales, creador/intención/huella inicial y timestamps técnicos. `CHECK` evita autorreferencia directa; índices por padre y orden nombre/ID. Nombres iguales no se fusionan ni tienen una unicidad global artificial.

Los campos opcionales se guardan en `fields` JSONB **específico de Lugares**, con forma cerrada validada tanto al escribir como al leer la ficha. No es un almacén genérico de entidades ni acepta propiedades arbitrarias. `name/kind` son columnas normales y no se duplican en ese JSON. Contiene alias, nombre corto, descripción, ficha técnica, organización descriptiva, notas internas, provincia/cantón/distrito/dirección/coordenadas, acceso/transporte/alimentación/hospedaje/equipo, procedencia y fecha de verificación opcional. Es una decisión técnica reversible sobre la propuesta de campos de etapa 1; no agrega módulos de instituciones/contactos.

Vacíos opcionales se conservan como null; alias ausentes como lista vacía de nombres registrados. No se hereda información del padre, no se deduce vigencia, disponibilidad o unidad y no se geocodifica. Fechas de verificación solo si se proporcionan; los timestamps automáticos son técnicos, no acreditan revisión de contenido.

La edición recibe **todos** los campos propios normalizados, incluidos null/listas vacías explícitos. Rechazar un envío incompleto evita borrar un campo omitido por accidente. `parentId` y `active` no son propiedades editables dentro de `values`: sus cambios tienen comandos separados. Se rechazan campos desconocidos, archivos/objetos en controles textuales, coordenadas no finitas o parciales, fechas irreales y textos/alias que excedan límites; no se truncan.

UUID de comandos se normalizan a minúsculas después de validarlos; las comparaciones de ciclo también usan el ID canónico cargado de DB. Así, cambiar el formato de un UUID a mayúsculas no elude autorreferencia/ciclos ni crea una falsa diferencia al reubicar. No se modifica la normalización de identificaciones de personas.

`place_changes`: lugar, actor, operación, versión anterior/nueva, diferencia por campo e instante técnico. Contiene solo campos cambiados; creación no copia masivamente desconocidos. Misma transacción que la ficha y un evento de `audit` con lugar, operación/versiones y nombres de campos, sin repetir valores sensibles en el texto global. No hay endpoint/función de borrado, cascada destructiva o retención automática.

No se añadieron tablas de fotografías/contactos, columnas de vínculo en requests/outings ni snapshots de convocatorias: corresponden a las etapas siguientes.

## 3. Permisos y principal confiable

Los servicios reciben el principal obtenido por una futura frontera autenticada (`staff()`), **nunca un subject/grants aceptado de FormData o JSON del navegador**. Esta etapa no publica endpoints que acepten esos argumentos. La lista de grants del principal recibido no se usa como autoridad: las consultas y mutaciones releen `grants` por el subject autenticado, sin caché entre usuarios.

| Operación implementada | General | Admin solo | Unidad sola | Sin sesión |
| --- | --- | --- | --- | --- |
| Catálogo/ficha/historial/impacto (`places.read`) | Sí | No | No | No |
| Crear/editar/mover/activar-desactivar | Sí | No | No | No |
| Selector para crear salida | Sí con unidad válida | No | Unidad propia válida | No |
| Selector para editar salida | Salida editable autorizada | No | Salida editable de unidad propia | No |
| Selector para datos comunes de request | Todos los bloques autorizados y alguno editable | No | Solo si gestiona todas sus unidades | No |

Se implementó el contrato mínimo de D01 conforme al segundo prompt: selector contextual, sin acceso de gestión por unidad. No se habilitó en ningún formulario. `places.select` requiere unidad explícita incluso para general; el servicio además comprueba permiso actual de creación/edición, unidad existente o unidades cargadas del recurso, y ámbito común de una serie. El contexto no concede acceso ni se convierte en token de autorización. Seleccionar un sitio no asigna la unidad de una salida.

El selector devuelve exactamente `id`, `name`, `kind`, `path` (ID/nombre) y `selectionVersion`. No lee/devuelve `fields`, notas internas, contactos, coordenadas o historial. Las políticas de copia pública de D02 y las asociaciones/fotos futuras no están habilitadas. El acceso a recursos existentes conserva su matriz anterior; la regresión de autorización ejecutó acciones/handler previos reales con transporte de sesión simulado.

## 4. Ciclo de vida y consultas

Elegibilidad para nuevas selecciones = activo propio y todos sus superiores activos. Desactivar un superior cambia solo su fila/versión; no pone a sus hijos individualmente inactivos. Reactivarlo recupera elegibilidad únicamente de los descendientes que ya eran activos. Activar un lugar bajo un superior inactivo se rechaza con error de estado.

Se implementó la propuesta local de D04: reubicar bajo una cadena inactiva es posible con confirmación de impacto y versión de estructura; conserva `active` propio y vuelve al nodo no elegible. Crear bajo una cadena inactiva requiere declarar el nuevo nodo inactivo. Ninguna operación modifica otros lugares o recursos para forzar consistencia aparente. Estos contratos locales quedan documentados para la UI, no cambian una política desplegada.

`getPlace`: ficha completa solo para general, incluso si está inactiva; ruta, elegibilidad y versión de cadena. `listPlaces`: nombre (búsqueda literal sin convertir nombres en identidad), tipo, estado propio, padre y página; 25 resultados, orden nombre/UUID y última página válida. La búsqueda por alias/ruta y la vista de árbol son extensiones futuras de UI, no se declaran probadas aquí. `placeHistory`: últimos 100 eventos del lugar, sin prometer paginación histórica todavía. `previewPlaceStructure`: cadena vigente/propuesta, versión, descendientes y cantidad potencialmente elegible por su subcadena; esa cantidad no cambia estados ni acredita un impacto ya aplicado.

Referencias antiguas de lugares no elegibles siguen consultables por general. La lectura por permisos de una salida futura usará sus snapshots en etapa 4; no se concede `places.read` a una unidad para simular esa integración antes de existir.

## 5. Transacción, ciclos y versiones

Bloqueo reservado al dominio: par de enteros PostgreSQL **(1095972431, 1347174739)**, contrastado con las llamadas existentes. Usa la familia de dos claves enteras; no reutiliza las claves bigint de migraciones/importaciones/grants. Nombre lógico: `LUGARES_CATALOG`.

Mutaciones:

1. Releer y bloquear en compartido las filas de grants de ese subject, ordenadas por role/unit; comprobar operación.
2. Adquirir asesor transaccional exclusivo del catálogo y repetir la autorización. Los grants bloqueados no se pueden revocar a mitad del cambio.
3. Cargar ficha/versión y cadena desde DB, validar superior/ciclo/elegibilidad y token de impacto. No confiar en el preflight ni en grants/versiones suministrados como autoridad.
4. Modificar una fila, incrementar su versión, guardar diferencias y audit atómicamente. La edición normal no recorre convocatorias para reescribirlas.

Las consultas son `READ ONLY`, con asesor compartido y `READ COMMITTED`: una espera no congela un snapshot previo de grants antes de autorizar. El asesor mantiene consistente el catálogo durante las lecturas de rutas/filas; no sustituye la futura revalidación de permisos/versiones cuando se guarde una convocatoria.

Tokens de cadena incluyen IDs, padres, versiones y estados propios; los de impacto incluyen también el inventario/versiones de descendientes. Un cambio en un ancestro o descendiente después de la previsualización invalida la operación, incluso si la versión del nodo principal no cambió. No hay reloj ni dato de proveedor en esas identidades.

Dos movimientos A→B y B→A concurrentes se serializan: el segundo verifica la estructura confirmada por el primero y falla; no pueden crear un ciclo mediante los comandos. Un error SQL/audit revierte lugar, diferencias e intención de creación juntos. No-op confirmado devuelve `unchanged`, sin incremento de versión ni otra auditoría.

**Límite explícito:** FK y CHECK cubren huérfanos/autorreferencia; los ciclos largos se evitan por el protocolo de los comandos cooperantes. Un escritor SQL que lo omita puede corromper el árbol. La lectura detecta una cadena corrupta y devuelve error sin reparar, truncar o entrar en un bucle. No se modificaron roles reales ni se declara protección universal contra herramientas que ignoren el protocolo.

## 6. Resultados y reintento

Mutaciones devuelven `PlaceMutationResult`, compatible con `FormResult`: `saved:true` exige `id`, `version` y `outcome` (`created/updated/moved/status-changed/unchanged/replayed`). Los fallos admiten generales y campos conjuntamente; metadata inválida de intención/versiones/objeto no se atribuye artificialmente a un control editable. Versión obsoleta o permisos son generales; nombre, coordenadas, superior inválido/cíclico o confirmación de impacto tienen feedback específico.

`checkedFormResult` permanece intacto y solo proyecta feedback/destino. Un consumidor futuro que necesite el payload de Lugares debe validar/conservar ese contrato especializado sin casts amplios; no inferir éxito de un string, objeto o ausencia de error. Los tipos negativos verifican payload obligatorio, contradicciones y que el DTO de selección no tenga notas internas.

Creación usa unicidad `(created_by,creation_intent_id)` y huella del comando normalizado. Repetir misma intención/payload devuelve el lugar existente; otro payload da conflicto. Dos peticiones idénticas concurrentes crean una entidad/evento. Reintento después de rollback puede usar la intención anterior. Si se perdió la respuesta después del commit, la misma intención permite consultar el resultado confirmado; no representa una segunda creación. No se promete idempotencia durable genérica de todos los comandos ni envío exactamente una vez.

Las consultas usan `PlaceQueryResult<T>` (`data` o `error`), sin `saved`; no se presentan como persistencia ni se fuerza FormResult a un SELECT. No hay consumidores UI nuevos en esta etapa.

## 7. Migración y seguridad del destino de prueba

0001–0005 y el catálogo derivado de la baseline permanecen intactos. El ejecutor numerado normal aplica 0006; no se creó otra fuente de esquema. La suite de migraciones añadió 0006 a su lista esperada y comprobó catálogo vacío sin semillas, evolución compatible con datos ficticios, repetición sin cambios, checksums, fallo/reintento y ejecución concurrente. Los registros anteriores de migración/esquema y auditoría de negocio se conservan.

Comandos reproducibles desde el repositorio:

```sh
source scripts/local-env.zsh
node scripts/ci/check-runtime.mjs
npm run test:unit
npm run test:places
npm run ci:typecheck
npm run test:contracts
npm run lint
npm run format:check
npm run test:security:build
```

`test:places` reutiliza el ejecutor existente `tests/registry-import/run-local.mjs` con grupos `places`, `schema-migrations` y `authorization`. Su nombre de carpeta es una reutilización del ejecutor, **no** una importación de padrón ni de datos históricos. Crea un clúster PostgreSQL 18.7 en un directorio temporal nuevo, loopback 55532; verifica versión/directorio y usa bases aleatorias `asvo_integration_test_*`, que el hijo vuelve a validar antes de escribir. No usa dotenv de aplicación. Las conexiones de proveedor heredadas se eliminan del entorno y cualquier petición fetch de la suite de Lugares se cuenta y rechaza.

El clúster/bases/archivos temporales se retiran en finally. En el sandbox initdb falló por memoria compartida y la prueba HTTP por permiso de escuchar en loopback; ambas se repitieron con ejecución autorizada fuera del sandbox, manteniendo los mismos destinos desechables y copias de compilación. Ningún fallo motivó usar la base persistente o bajar las restricciones de destino.

No ejecutar `db:migrate` con el entorno habitual de la aplicación para comprobar esta etapa: el comando anterior ya prepara sus bases de prueba. 0006 sigue pendiente para cualquier destino persistente, que no fue consultado ni modificado. Su eventual publicación/aplicación requiere otra instrucción y revisión de estado/plan del destino.

## 8. Evidencia ejecutada

- **135 unitarias correctas** en el proyecto, incluidas ocho nuevas de Lugares: tipos/entradas, campos múltiples, límites, fechas/coordenadas desconocidas/zero, metadata general, cadenas/ciclos/selector, políticas y UUID canónico.
- **51 controles de integración de Lugares** más sus aserciones internas, en PostgreSQL real desechable: jerarquía de varios niveles y hermanos/homónimos; creación repetida/concurrente/payload distinto; ediciones/versiones/no-op; superior inactivo/activación/movimiento; tokens de estructura obsoletos; ciclos y movimientos simultáneos; UUID uppercase; permisos y grants falsificados/revocados; selector mínimo y recurso de otra unidad/serie mixta; rollback de edición/alta/auditoría; historial/página agotada y diagnóstico de corrupción manual.
- **Regresiones schema-migrations y authorization correctas**: esquema vacío y anterior compatible con datos conservados; llamadas directas previas sin sesión, otra unidad, admin solo, fotos/enlaces/capacidades y aislamiento entre usuarios. Las reglas no se sustituyeron por dobles; solo el transporte de sesión/Next en la suite previa conserva su simulación existente.
- **Tipos, contratos, lint y formato correctos**. Inventarios ampliados: 11 módulos exclusivos de servidor y 13 servicios auditados; sin dependencias hacia app ni ciclos nuevos.
- **Build Webpack/HTTP aislados correctos**, en copia temporal sin .env ni DB de aplicación: headers, capacidades inválidas, providers local y rechazo del cron sin autorización; el compilador rechaza un cliente que importe base de datos. Transporte externo bloqueado; ninguna consulta SQL de compilación.
- Las salidas ficticias anteriores permanecen idénticas tras las operaciones de Lugares. En esa suite, cero personas/pólizas/inscripciones/informes/enlaces/correos creados por los casos. La migración de esquema también conserva los datos ficticios previos de sus regresiones.

No se ejecutó CUA ni una matriz visual de Lugares: no hay pantallas de este módulo. No se verificaron Entra/SharePoint/Neon reales, permisos de infraestructura, CI remota o sesiones institucionales. Esas pruebas no se sustituyen por la integración interna ni por HTTP local del proyecto existente.

## 9. Cobertura y límites

Se midieron módulos puros en `npm run test:unit:coverage`; el denominador explícito incluye validación/jerarquía, no SQL, migraciones, acciones/React, proveedores o el producto completo. El informe está en `coverage/unit-summary.json`, ignorado por Git. La medición final con las 135 pruebas mostró 100/100/100 % (líneas/ramas/funciones) en jerarquía y 98,48/85,12/86,67 % en validación. Son métricas de estos módulos puros, no cobertura de integración o de la plataforma. No se eliminaron defensas/tests para obtener 100 % ni se añadieron umbrales globales por este módulo.

Pendientes al cierre histórico de esta etapa: interfaz y consumidores autenticados reales (etapa 3, implementada posteriormente en su informe enlazado), integración/snapshots de convocatorias (4), reutilización de logística/visibilidad pública (5), fotografías y protección de nuevas referencias (6), contactos con módulo maestro real (7), CUA/auditoría final (8). Los DTOs y consultas son preparatorios; no autorizan una copia/publicación o un backfill de textos actuales. La búsqueda actual es por nombre; alias/ruta y UI de árbol no están implementados. Nuevos permisos de fotos/contactos no se habilitan anticipadamente.

D01/D04 se concretaron solo en esta base local conforme al prompt; D02, D03, D05 y D06 siguen sin resolver por implementación: privacidad/copias, galería, dependencia de funcionarios y retención. No hay eliminación automática. Mantener el historial y las excepciones documentales de la migración pausada fuera de este trabajo.

La [etapa 5 local](logistica-y-snapshots.md) incorpora exclusivamente la allowlist de textos públicos con aprobación expresa por operación. No declara pública la ficha maestra ni resuelve la política institucional de datos sensibles/contactos D02.
