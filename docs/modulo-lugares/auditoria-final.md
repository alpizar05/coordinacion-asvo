# Auditoría integral y cierre local de Lugares — etapa 8

## Conclusión y alcance del cierre

**Etapas 1–6 implementadas/documentadas según sus alcances locales; regresiones automatizadas correctas. Etapa 7 bloqueada por falta del módulo maestro de funcionarios/contactos.** La revisión integral se ejecutó sobre el árbol local, conservando los cambios previos. Este cierre no declara completada la matriz visual, todo el módulo de producto, la accesibilidad integral o una publicación.

No se modificó código funcional en esta etapa: no se reprodujo un defecto nuevo que justificara corregirlo. Sí se actualizó la evidencia del error general de proveedor de fotos, antes pendiente de repetir CUA. No se cambiaron reglas para facilitar las pruebas, pruebas/snapshots, roles efectivos, proveedores, configuración remota o datos reales. La migración histórica permanece **PAUSADA**, sin leer su lote ni ejecutar/modificar su revisor, importador o marcas. El literal de unidad pendiente de aquella migración no se resuelve mediante Lugares.

Registro reproducible: [verificación](../../tests/places-final-audit/verification.json), [revisión local y hashes](../../tests/places-final-audit/revision.json), [persistencia CUA](../../tests/places-final-audit/persistence.json), [limpieza](../../tests/places-final-audit/cleanup.json). La referencia es el commit base más el código local identificado por hashes, no un commit nuevo. Los archivos de otras tareas ya presentes en el diff no se publicaron, limpiaron ni reinterpretaron como parte de esta auditoría.

## Inventario de implementación

| Etapa | Implementación localizada | Evidencia y límites |
| --- | --- | --- |
| 1 — Diseño | [Diseño](diseno.md), jerarquía, copias/snapshots, audiencias y decisiones D01–D06 | Contrato documental; no equivale a ejecución de todas las decisiones propuestas. |
| 2 — Modelo y autorización | `place-types`, `place-validation`, `place-hierarchy`, `place-store`, `place-management`, `place-queries`; 0006 | 51 controles SQL nuevos en esta ejecución; unitarias y contratos. [Informe base](base-y-permisos.md). |
| 3 — Gestión | `/coordinacion/lugares`, ficha, editores y estructura; `app/actions/places.ts` | Catálogo, filtros, paginación ya existente, versiones e historial. CUA histórica [gestión](gestion-coordinacion.md) y regresión nueva acotada descrita abajo. |
| 4 — Convocatorias | `outing-place-association`, `place-association`, creación/editor/series/herencia; 0007 | 30 controles SQL, regresiones; [informe](integracion-convocatorias.md). CUA de alta y otros recorridos no se declara completa. |
| 5 — Logística | `place-information`, `outing-place-information`, componentes de revisión por campo, datos comunes; 0008 | 34 controles SQL y regresiones de resumen/vista del 70; [informe](logistica-y-snapshots.md). |
| 6 — Fotografías | `place-photo-types`, `place-photo-sources`, `place-photo-management`, acciones/endpoint privado, PhotoDialog/consumidores; 0009 | 35 controles SQL/Graph simulado, regresión de uploads, CUA anterior y nueva. [Informe](fotografias.md). |
| 7 — Funcionarios | No existe módulo maestro ni asociación persistente | [Dependencia y contrato futuro](dependencia-funcionarios.md). Diseño solamente; NO implementada. No tablas ficticias, autoasociaciones por nombre ni interfaz aparentemente operativa. |
| 8 — Auditoría | Este informe, logs locales y seguimiento | Ejecutada en el alcance registrado; pendientes visuales/institucionales/remotos explícitos. |

## Invariantes contrastados con código y pruebas

### Identidad, jerarquía y permisos

IDs UUID estables, un superior opcional, ramas y niveles sin limitarse a ASP/sector. `placeChain` valida la cadena y rechaza corrupción; no trunca silenciosamente ciclos. Las mutaciones cooperantes de catálogo serializan movimientos con advisory lock transaccional y revalidan impacto/versiones: dos movimientos simultáneos no crean un ciclo. La restricción SQL evita autorreferencia; los ciclos indirectos dependen del servicio cooperante, no de una garantía SQL frente a escrituras arbitrarias por un administrador de base.

Desactivar no reescribe hijos ni snapshots. Un ancestro inactivo vuelve inelegible la cadena para nuevas selecciones; estado propio y disponibilidad efectiva son distintos. Reactivar un descendiente exige cadena disponible. No hay borrado físico desde UI o cascadas destructivas. Creación con intención, reintento y versión obsoleta conservan identidad/historial en los casos probados.

[authorization.ts](../../lib/authorization.ts) incorpora `places.read`, `places.create`, `places.update`, `places.move`, `places.set-status`, `places.photos.manage` para **general**. `places.select` exige contexto de convocatoria/unidad autorizado. Administración sola no recibe gestión por analogía; unidad no administra el catálogo ni fotos maestras. Los servicios releen grants, no confían en un objeto de permisos proporcionado por el consumidor. Se probaron sin sesión, admin, unidad autorizada/otra unidad, principal falsificado y revocación. Layout/botones no sustituyen validación de servidor. La jerarquía geográfica no concede permisos.

### Convocatorias, procedencia y datos anteriores

Se conserva texto libre anterior; no autoasociaciones por nombre. La asociación nueva es una elección explícita y revalidada, con ruta/versiones y etiqueta aprobada. Individual permite edición directa; bloques conservan personalización/herencia por `outing_overrides`, alcance común y revisión explícitos. Crear varios periodos mantiene unidad/cupos/fechas elegidos, sin inferirlos de un lugar.

Información se copia por campo y fuente elegida (propia o superior). Null/desconocido no equivale a vacío aprobado; borrar exige elección explícita. La fuente o jerarquía obsoleta produce conflicto general, sin aplicar automáticamente datos recientes. Cambiar ficha, logística, fotos, jerarquía o estado no reescribe convocatorias/informes anteriores. Los tests preservan también logística propia legada cuando antes no había defaults comunes.

### Fotografías, lectura y compensación

Gestión maestra por general; reutilización autorizada desde la cadena para destinos permitidos. No asignación implícita. Se comparte original y se copian derivados/metadatos aprobados con procedencia. Límite actual seis por convocatoria; seis propias por lugar es el límite conservador local documentado, no cierre institucional de D03.

Autorización antes de bytes; Sharp/Graph fuera de transacciones con locks; preflight y confirmación revalidan permisos, versiones y límites. Pruebas cubren bloqueo concurrente, fuente cambiada, permiso revocado durante PUT, fallo de persistencia, timeout incierto, reintento, límites, referencia compartida e inactiva/retirada y fencing. No se promete entrega/carga exactamente una vez ni ausencia de efectos después de un commit cuyo resultado no llegue al cliente.

Se contrastaron los tres controles de referencias en `photo-upload-workflow.ts`: incluyen `place_photos` sin filtrar posición/actividad, además de fotos comunes/salidas y la comprobación histórica opcional ya existente. Retirar una foto no elimina su original. 0009 incorpora el trigger de protección vigente. Las pruebas usan Graph simulado (PUT/DELETE sobre memoria), nunca el limpiador real.

`/api/lugares/fotos/[id]` es privado/contextual y devuelve derivados, no redirects a Graph; 404 denegado y `private, no-store` permitido. `/api/fotos` no incorpora el catálogo mediante UNION: conserva lectura autorizada de copias de convocatorias. DTO de selección y snapshot público son proyecciones mínimas; notas internas y ficha maestra no se exponen por asociación. No hay contactos estructurados que publicar en esta etapa.

### Reglas preservadas

Las regresiones verifican permisos, errores/contratos, límites transaccionales, versiones, cupos, espera/promoción FIFO, auditoría/outbox atómicos, enlaces 70 y borrador/finalización de informes. No se modificaron esas reglas en esta auditoría. Las pruebas comprueban escenarios concretos, no equivalencia matemática de todos los estados posibles.

## Comprobaciones nuevas de esta ejecución

Runtimes activados mediante `scripts/local-env.zsh`: **Node 26.13.1, npm 11.7.0, PostgreSQL 18.7**. Sin instalación de dependencias ni .env reales. El runner crea clúster nuevo, comprueba versión/data_directory antes de escribir y pasa únicamente URL loopback autorizada al ejecutor. Los fallos iniciales del sandbox (memoria compartida/puerto HTTP) se resolvieron ejecutando los mismos comandos locales autorizados; no eran fallos de las funcionalidades.

| Comprobación | Resultado y archivo |
| --- | --- |
| TypeScript | Correcto; `types.log`. |
| Lint | Correcto, 1007 archivos; `lint.log`. |
| Formato | Correcto en el alcance configurado de Prettier; `format.log`. No se afirma formateo global de todos los TS/Markdown. |
| Unitarias | **151 correctas**, cero fallos; `unit.log`. No representa cobertura global del proyecto. |
| Contratos | 15 barreras server-only; 17 servicios; inventario 83 acciones/handlers en 27 archivos; `contracts.log`. Inventario estático no sustituye permisos por integración. |
| Integración | **15 grupos correctos**; `integration.log`. Cuatro específicos: 51 + 30 + 34 + 35 = **150 controles** de Lugares/asociación/logística/fotos, además de regresiones. No sumar estos controles a las unitarias como si fueran una suite homogénea. |
| Esquema | Base vacía, estado/plan sin escribir, segunda ejecución, adopción compatible/incompatible, checksums, rollback/reintento y ejecutores simultáneos. Marcas históricas, datos, cola y enlaces preservados; columnas nuevas sin inferencias y galería anterior intacta. |
| Build aislado | Next/Webpack, HTTP real de cabeceras/Auth.js/cron y rechazo del compilador server-only; `build.log`. Sin DB de aplicación ni proveedores. No se ejecutó otro build remoto/Turbopack en esta etapa. |
| Revisión de secretos acotada | Secretlint sin hallazgos en 11 servicios/acciones seleccionados; `secrets.log` vacío con exit 0. No se escanearon lotes privados ni archivos de entorno; no equivale a auditoría global o prueba absoluta de ausencia. |

Grupos ejecutados: places, place-associations, place-information, place-photos, photo-uploads, outing-editor, outing-forms, manual-series-contracts, legacy-operation-contracts, authorization, schema-migrations, summary, brief-contracts, registration-decision-contracts y workflow-transitions. No se retiraron ni debilitaron pruebas para cerrar tareas.

### CUA nueva — consumidores reales

Fixture `tests/places-photos-visual/fixture.mjs`, Next **3049**, PostgreSQL **55531**, copy temporal con red externa bloqueada. No hay flags de simulación agregados a producción: únicamente el fixture sustituye PhotoStore; auth, componentes, Sharp, ledger y SQL son reales. Desktop **1366×900**, móvil **390×844**.

- Editar lugar: foco inicial al encabezado; Nombre vacío → resumen y error junto al campo, `aria-invalid=true`, `aria-describedby` único y foco en Nombre. Corrección conserva formulario y retira su error. Escape abre confirmación de descarte; descartar devuelve foco a Editar lugar. Verificado en desktop con continuación del mismo formulario en móvil; no equivale a una matriz completa de todos los campos.
- Fotos: archivo sintético y metadatos/autorización. Doble clic móvil durante demora: pestañas, campos, archivo, cierre/cancelar y envío deshabilitados. Primer fallo se muestra como **general**, no atribuido al archivo; mantiene archivo, descripción, crédito y autorización. Mismo error observado en desktop. Reintento desktop confirma una foto y devuelve foco a Agregar foto; franja de éxito solo después del guardado.
- Catálogo desktop: tabla y filtro de nombre; abrir ficha muestra «Volver a lugares» con criterios. Regreso en móvil mantiene filtro, fila y foco al enlace de origen. Atrás vuelve al detalle con procedencia. `scrollWidth=390` a ancho 390 en el listado observado; no certifica todos los formularios.
- Persistencia SQL posterior: **28 lugares, una foto activa y un evento de lugar**, descripción/crédito correctos, **cero outbox/demo_mail**. La edición inválida/descartada no creó evento. No se presenta un callback simulado como commit.

Capturas: [error general desktop](../../tests/places-final-audit/desktop-photo-general-error.jpg), [regreso móvil](../../tests/places-final-audit/mobile-filter-return.jpg). Se actualiza solo la celda concreta de error de proveedor de [matriz de fotos](matriz-visual-fotografias.json); no se completa por analogía la familia entera.

### Evidencia histórica conservada y límites

Las matrices [gestión](matriz-visual-gestion.json), [convocatorias](matriz-visual-convocatorias.json), [logística](matriz-visual-logistica.json) y [fotografías](matriz-visual-fotografias.json) siguen distinguiendo consumidor, viewport y alcance. Las capturas/commits previos no se renombraron como evidencia nueva. Las pruebas nuevas corren sobre revisión final; CUA anterior sigue siendo histórica y parcial, especialmente tras cambios compartidos posteriores. Las regresiones nuevas de edición/fotos/catálogo aportan una muestra, no revalidan toda celda previa de otras pantallas.

**Pendientes visuales:** alta independiente/multiperiodo y variantes de nuevo bloque en ambos viewports, todos los roles por UI, series completas, desvincular/restaurar, selección de otro lugar, límites/retirada/conflictos prolongados, formularios largos, errores múltiples/secciones ocultas y contexto multinivel exhaustivo. SQL cubre varios de esos comportamientos, pero no sustituye su CUA. No se probaron lectores hablados, dispositivos físicos, otros motores, zoom/forced-colors ni toda la navegación por teclado. ARIA/AX/foco observados no equivalen a lector hablado.

## Migraciones y operación futura — no ejecutadas en destino real

| Migración preparada | Efecto |
| --- | --- |
| 0006_places | Catálogo, padre restrictivo, versión/creación e historial. Sin seed. |
| 0007_outing_place_snapshots | Vínculos opcionales y snapshots en requests/outings; pares íntegros, sin backfill. |
| 0008_place_information | Procedencia por campo para datos aprobados; datos anteriores preservados. |
| 0009_place_photos | Galería, referencias restrictivas/snapshots y protección de originales. |

Ejecutadas solo en bases desechables con el mismo ejecutor numerado; no se cambió checksum anterior ni schema.sql como segunda fuente. Preparación/migración no cargó catálogo demo, enlaces, notificaciones ni correo. La prueba de adopción no significa que un destino remoto sea compatible: necesita evaluación propia autorizada.

Para eventual publicación se deberá coordinar migraciones y código: **0009 debe existir antes del código/compensador que consulta place_photos**, junto con 0006–0008 y sus dependencias previas. No activar limpieza, workflows ni jobs para comprobarlo ahora. Respaldos/recuperación, índices/rendimiento bajo volumen real, permisos de PostgreSQL/Graph, despliegue remoto y CI remota siguen comprobaciones separadas. No se promete rollback automático de operaciones destructivas.

## Cierre, pendientes y próximos pasos

1. Ejecutar la matriz visual restante por consumidores con persistencia local donde corresponda, sin cerrar lectores/dispositivos/otros motores por inspección DOM.
2. Diseñar/verificar el módulo maestro de funcionarios antes de asociaciones. Definir gestor de ficha, datos compartibles por audiencia y significado de principal/alternativo por función. **La asociación de etapa 7 sigue bloqueada**, no omitida ni completada por documentación.
3. Resolver decisiones institucionales D03 (política de galería) y D06 (retención) y planificar comprobaciones remotas/publicación solo cuando se autoricen. No borrado automático ni contactos públicos por defecto.

Fixtures de ejecución retirados, puertos/procesos del fixture detenidos, viewport restaurado y pestaña de prueba cerrada. Se conservan código de fixtures sintéticos y evidencia reproducible, sin credenciales reales. [Limpieza comprobada](../../tests/places-final-audit/cleanup.json). **No publicación, GitHub, workflows o cambios en beta/proveedores.** La pausa de migración histórica no cambia.

### Repetir comprobaciones automatizadas locales

```sh
source scripts/local-env.zsh
npm run check
npm run lint
npm run format:check
npm run test:unit
npm run test:contracts
node tests/registry-import/run-local.mjs places place-associations place-information place-photos photo-uploads outing-editor outing-forms manual-series-contracts legacy-operation-contracts authorization schema-migrations summary brief-contracts registration-decision-contracts workflow-transitions
npm run test:security:build
```

Para CUA usar el fixture documentado en [fotografías](fotografias.md), sin env reales, y detenerlo al finalizar. No sustituir estos comandos por db:setup contra una base persistente. Ninguno autoriza importar el lote histórico o publicar.
