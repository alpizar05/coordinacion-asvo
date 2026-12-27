# Lugares — gestión en Coordinación (etapa 3)

Implementación **local** sobre la base de etapa 2. Catálogo y ficha protegidos por Coordinación general; sin publicación, cambios de infraestructura o aplicación de 0006 en bases persistentes. La migración histórica de datos sigue **PAUSADA**: no se leyó su lote, no se ejecutó su revisor/importador ni se modificó su implementación. Los datos previos del workspace se preservaron.

## Implementación y límites

- `/coordinacion/lugares`: catálogo de 25 resultados por página, búsqueda literal por nombre, tipo y estado propio. Reutiliza la consulta existente (no trae el catálogo entero al cliente). Orden por nombre/ID, última página válida y estado vacío explícito. No agrega búsqueda por alias ni árbol expandible.
- `/coordinacion/lugares/[id]`: ficha propia, ruta de superiores, estado propio y disponibilidad efectiva diferenciados; datos desconocidos como «Sin registrar»; últimos 100 cambios y valores anteriores/nuevos autorizados. No ofrece borrado físico, fotografías ni contactos todavía.
- `PlaceEditor`: alta con intención estable por intento, selección explícita de tipo/estado, padre opcional buscado por páginas en cualquier nivel, edición de todos los campos actuales. Nombre, alias, descripción/ficha, ubicación/coordenadas, fuente/verificación y logística. No representa herencia que todavía no existe. La intención persiste ante fallos; una creación nueva posterior tiene otra intención.
- `PlaceStructure`: reubicación y activación/desactivación requieren consultar y confirmar el impacto. El token vincula la estructura completa; no se sustituye por el token de creación del padre. Se conserva la versión original del formulario y el servidor detecta obsolescencia. La cuenta de cadenas propias activas de la subestructura es orientativa: no se presenta como cantidad exacta de cambios o de inscripciones afectadas.
- Las acciones visibles de ficha son formularios de gestión (no un nuevo menú de fila). Se conservan `RowActionPanel` y sus variantes desktop/panel inferior móvil sin modificaciones. No se transforma un menú existente en modal.

`app/actions/places.ts` autentica cada llamada, comprueba política, adapta FormData y delega a los casos/consultas de etapa 2. Las consultas y mutaciones vuelven a leer permisos reales del destino local de prueba. No se confía en el menú, el padre, los grants recibidos del cliente ni el contexto de regreso. Administración sola y usuarios de unidad no gestionan este catálogo.

`lib/place-presentation.ts` comparte etiquetas, URLs y la adaptación estricta de controles escalares: duplicados y File como texto se rechazan; una edición incompleta no convierte ausencias en borrados. Reutiliza las reglas existentes y mantiene errores generales/metadatos fuera de campos ficticios. Las eliminaciones de valores propios opcionales son explícitas mediante su control vacío; la base existente conserva la auditoría anterior/nueva.

La función UUID pura se trasladó, con idéntica expresión y firma, a `form-input.ts`; `registration.ts` la reexporta para sus consumidores existentes. Fue necesario para reutilizar la validación en un cliente sin arrastrar `node:crypto` al bundle. No se cambió su regla ni se duplicó el validador.

## Formularios y navegación

Se reutilizan `ActionModal`, `CoordinationModal`, `FormField`, resumen/feedback, `checkedFormResult`, `StatusRibbon` y `TableFilters`, sin modificar sus contratos. Guardado explícito confirmado es la única rama de cierre/refresh/destino. El alta comprueba además el ID de ficha antes de navegar. La confirmación «Lugar creado» usa la franja temporal vigente.

- Principal verde, secundarias blancas y cierre X sutil; el descarte destructivo conserva el componente compartido. No se modificaron estilos del portal público.
- Secciones nativas de ficha/ubicación/logística conservan DOM; el revelado abre la sección que contiene el campo antes de enfocar. IDs/ARIA provienen de `FormField` y son únicos por instancia.
- Correcciones independientes, error general y campos simultáneos, datos y modal conservados; `inFlight`, `pending` y `finally` siguen en ActionModal. No hay subida ni campos de archivos en esta fase.
- El selector de padre usa radios nativos con indicación inmediata de selección y estado de consulta. Sus eventos actualizan `dirty` y el error asociado a padre mediante dependencias existentes. Descartar restablece el superior; las respuestas tardías después del cierre se invalidan mediante una generación local. No se guarda mientras se está comprobando una selección o un impacto.
- Los errores de búsqueda/consulta se muestran dentro del selector, conservando la selección verificada. No se inventa una relación si la consulta falla.
- Filtros URL: `buscar`, `tipo`, `estado`, `pagina`. Cambiar criterios reinicia página/posición usando la base existente. En móvil, modal de filtros y etiquetas removibles discretas; en desktop controles visibles. La búsqueda principal tiene límite 150 compatible con el contrato de contexto; la del padre 240, conforme a su consulta.
- La allowlist de navegación se amplió de forma acotada para catálogo/ficha y anclas `lugar-UUID`. `ContextDetailLink`, `ContextReturnLink`, `NavigationPageBoundary` y `NavigationResults` conservan fila/página y criterios en lista → ficha → regreso. Las búsquedas libres siguen en memoria, sin nuevas preferencias ni fichas/formularios en storage. Las entradas directas tienen regreso habitual. Los enlaces a superiores son navegación habitual; no se promete conservar una cadena contextual a través de todos los ancestros.

## Pruebas ejecutadas

Runtimes activados con `source scripts/local-env.zsh`: **Node 26.13.1, npm 11.7.0 y PostgreSQL 18.7**.

| Comprobación | Resultado y alcance |
| --- | --- |
| `npm run ci:typecheck` | Correcto en copia limpia sin .env ni .next previo. |
| `npm run lint` / `npm run format:check` | Correctos; formato valida el alcance configurado del proyecto, no una certificación de todo CSS/TSX. |
| `npm run test:unit` | **139** correctas: cuatro nuevas de adaptación FormData, campos independientes, reemplazo completo, impacto y privacidad/URLs/contexto. |
| `npm run test:contracts` | Correcto: 78 entradas clasificadas en 25 archivos; 9 módulos de acciones, 13 servicios y 11 barreras server-only. Inventario estático, no sustituye acceso efectivo. |
| `npm run test:places` | **51 controles SQL de Lugares**, migraciones desde cero/adopción compatible/incompatible/checksums/concurrencia y regresión de autorización. Clúster retirado. |
| Acciones reales dentro de autorización | Cuatro entradas de Lugares denegadas sin sesión, admin solo y unidad; alta general real por FormData, replay sin auditoría extra, errores independientes, búsqueda/lectura/impacto, cambio de estado y versión obsoleta. No se sustituyen reglas/transacciones por dobles. |
| `npm run test:security:build` | Compilación Webpack y HTTP aislados correctos, sin .env, DB de aplicación ni proveedores; se comprueba rechazo de imports cliente→servidor. |
| CUA consumidor real | Desktop **1366×900**, móvil **390×844**; ver matriz para alcance por recorrido y evidencia. No es suite autónoma CI. |

No se midió una nueva cobertura global. Las pruebas puras agregadas son parte del denominador explícito; la medición de etapa 2 sigue siendo histórica.

### CUA y persistencia: qué se comprobó realmente

Se inició `tests/places-visual/fixture.mjs`: copia temporal sin env reales ni `.codex`, clúster nuevo y verificación de directorio/puerto/versión antes de escribir. Aplicó migraciones solo allí. Sembró **28 lugares ficticios**, permisos ficticios de general/admin y ninguna salida/persona. Next local puerto 3046, PostgreSQL reservado 55528. Fetch externo bloqueado; la consulta de metadata de Next usa doble offline. No se incluyeron lotes reales ni clientes de importación.

Se usaron rutas, sesión demo, componentes, validadores, servicios y SQL reales. Solo la copia temporal de la acción añade demora 1600 ms, fallos de respuesta seleccionables y un registro de operación/modo sin payloads. Éxitos delegan a la acción real. Los fallos generales/de campos usados en CUA se producen **antes del commit**. No se extrapolan a fallos posteriores al commit ni a entrega exactamente una vez.

- Desktop: alta y edición con coordenadas cero, error de latitud en sección cerrada y foco `latitude`; generales/de campos, conservación, reintento exitoso sin recargar; conflicto de versión; reubicación con superior; activación; páginas fuera de rango `9999 → 2`, regreso a página 2 y foco en fila de origen; búsqueda vacía.
- Móvil: alta con búsqueda/selección de superior, edición de alimentación, reubicación a raíz, desactivación y activación; errores generales+campos simultáneos, resumen que revela fecha, descarte y retorno al disparador, filtros combinados, lista compacta, etiquetas removibles y regreso con búsqueda/estado, sin overflow en las vistas observadas.
- Doble clic durante demora: controles deshabilitados y Escape bloqueado durante pending. Desde la segunda pasada hay **10 invocaciones** registradas (una por cada envío observado, incluidos fallo/reintento y un rechazo por versión); no son diez commits ni un registro de las cuatro primeras operaciones. Se observaron una invocación en cada doble clic instrumentado. La deduplicación de alta también tiene prueba SQL separada.
- Los cambios concurrentes se simularon elevando **solo la versión de una ficha ficticia** mediante el helper guardado. Esto no es una operación de negocio ni genera auditoría; explica la diferencia entre versión final y número de eventos. El guardado obsoleto devolvió error general y no mostró éxito.
- SQL final: **30 lugares** (28 fixtures + 2 altas UI), **12 eventos/auditorías** de gestión, cero correo, salidas y personas. Se comprobaron nombres, padre, estado, alias, coordenadas cero, transporte y alimentación. [Persistencia ficticia](../../tests/places-visual/persistence.json), [eventos sin contenido](../../tests/places-visual/server-events.json) y [revisión/huellas locales](../../tests/places-visual/revision.json).

Hubo dos ajustes acotados durante la revisión: radios de padre con evento nativo para descarte/corrección y tamaño/alineación propios (los estilos globales los agrandaban); bloqueo de envío durante consultas auxiliares y descarte de respuestas tardías. La ruta jerárquica usa separadores visuales, conservando lista y enlaces accesibles. No se cambiaron cupos, estados, permisos de otros módulos, auditoría, notificaciones o proveedores.

Durante la segunda pasada se detectó que el override de viewport seguía la pestaña seleccionada del navegador: algunas transiciones llamadas inicialmente «móviles» seguían a 1366px. No se usan para acreditar móvil. Se cerró la pestaña auxiliar, se verificó `innerWidth=390`/`innerHeight=844` y se repitieron alta, edición, movimiento y ciclo de estado; las capturas `mobile-*-final.jpg` corresponden a esa pasada comprobada. El viewport se restauró al terminar.

## Matriz y pendientes independientes

[Extensión de matriz por consumidor](matriz-visual-gestion.json). No completa la matriz global ni cambia sus contadores históricos. Archivos/galería/contactos son no aplicables a esta etapa; no se presentan como controles probados.

Pendientes: rechazo inesperado y selección que falla durante carga mediante CUA, ciclo/ancestro inactivo en el consumidor UI (SQL sí ejecutado), matriz completa de teclado/Tab y foco de todos los estados, Atrás/Adelante/recarga/varias pestañas de contexto, 320px, zoom/forced-colors, lectores hablados, dispositivos físicos, otros motores y CI remota. DOM/ARIA y teclado acotado no son una prueba de lector hablado ni una declaración de accesibilidad integral. La integración con convocatorias/snapshots corresponde a etapa 4; logística pública/copias, fotos y funcionarios mantienen sus decisiones/etapas separadas.

## Repetir de forma segura

```sh
source scripts/local-env.zsh
npm run test:unit
npm run test:contracts
npm run test:places
npm run test:security:build
```

Para CUA manual con consumidores reales y **otra base desechable nueva**:

```sh
source scripts/local-env.zsh
npm run test:places:visual
# Abrir http://localhost:3046/audit/places
# Pruebas de respuesta: ?fault=general o ?fault=fields; ?fault=reject queda por ejecutar en CUA.
# Acceso directo: ?role=admin o ?role=none; sin parámetros vuelve a general ficticio.
# En otra terminal, solo mientras exista el fixture:
npm run test:places:state
# Al terminar: Ctrl+C en la terminal del fixture; esperar la confirmación de limpieza.
```

`test:places:state conflict` modifica únicamente la versión de «Centro ficticio CUA editado» creado por general en ese clúster reservado; usarlo solo para reproducir el conflicto documentado después de crear esa ficha ficticia. No es comando de migración ni de aplicación de datos.

El sandbox bloqueó inicialmente memoria compartida de initdb, conexión localhost y señal de cierre. Se solicitaron permisos solo para esos procesos de prueba; nunca se reemplazó el destino por una base persistente. Se retiraron aplicación, copia y clúster temporales, y `active.json`; permanecen fixtures reproducibles/evidencia ficticia. No se publica, despliega ni activa CI.
