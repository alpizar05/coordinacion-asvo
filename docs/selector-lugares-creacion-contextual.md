# Creación contextual de Lugares — etapa 2 local

Estado histórico de esta etapa: implementación y verificación local con Node 26.13.1 y PostgreSQL 18.7 desechable, sin datos reales, importación histórica, Graph, correo, publicación o cambios de infraestructura en esa ejecución. Posteriormente se publicó el código y se verificó únicamente apertura/cancelación desde Nueva convocatoria en producción, sin crear fichas: [registro y controles pendientes](verificacion-produccion-selectores-lugares.md). Migración histórica y funcionarios/contactos siguen en pausa; retención institucional pendiente.

## Alcance y composición

| Consumidor activo | Composición y evidencia nueva |
| --- | --- |
| Convocatoria individual (OutingPlacePicker) | Alta real local, selección mínima, texto/título preparados conservados, sin guardar convocatoria. Errores múltiples y foco en Tipo. Demora/doble clic, consulta fallida después del commit y recuperación sin repetir alta. |
| Datos comunes de serie (mismo picker) | Alta real local y selección, conservando «Actualizar estación o lugar» y texto. Ningún bloque actualizado. |
| Crear reunión (MeetingEditor) | Alta real local en 390×844; título y unidad preparados conservados, reunión sin guardar. |
| Crear superior desde ficha de Lugar (ParentPicker) | Superior nuevo raíz creado y seleccionado; hija y su nombre conservados sin guardarse. No se dedujo que fuera hijo de la ficha original. |
| Nuevas convocatorias/bloques, edición de reunión y reubicación de Lugar | Integración compartida localizada; CUA exhaustiva de estas variantes todavía pendiente. |

`PlaceAutocomplete` conserva la consulta y añade una ranura de creación. La capacidad se consulta al servidor y todas las operaciones revalidan permisos/contexto; seleccionar nunca concede `places.create`. General mantiene el alta exclusiva. No se crea por Enter, blur o cero resultados; la acción está disponible también con coincidencias y el fallo de búsqueda sigue visible.

`ContextualPlaceCreate` usa `CoordinationModal`, `FormField`, resumen y feedback compartidos, validación vigente y payloads específicos comprobados en runtime. Se abre mediante portal con alcance `.coordination-content`. Si ya hay un diálogo, ambos son hermanos DOM y solo el último ocupa la capa modal nativa; no hay formularios HTML anidados ni una segunda trampa JavaScript de foco. El original conserva su DOM/estado y no recibe eventos de cambio o submit del alta. Al regresar se enfoca el buscador original y se mantiene la consulta. El diálogo de alta no ofrece crear otro padre recursivamente.

La creación pide nombre precargado, tipo, padre existente opcional y estado explícito. No supone jerarquía, estado, descripción, logística ni fotografías. Los campos opcionales pueden completarse en Lugares. Texto libre continúa disponible donde ya era válido; no se convierte en una FK ni se ofrece como padre.

## Revisión, transacción y recuperación

`lib/contextual-place.ts` autoriza por contexto y operación, bajo las políticas existentes. La revisión no escribe; devuelve homónimos con nombre normalizado exacto (incluye tildes/mayúsculas), rutas y cantidad. No identifica personas/lugares por similitud ni impone unicidad global de nombres. Requiere confirmación explícita de revisión; al cambiar datos o padre se invalida. Una huella vincula comando y coincidencias/versions. El servidor vuelve a calcularla bajo el bloqueo del catálogo antes de crear; si cambió, pide revisar nuevamente. Muestra hasta 25 homónimos y el total, indicando revisar el resto en Lugares si se supera ese límite. Nombres parecidos no quedan descartados por esta revisión exacta.

Se reutiliza `createPlaceInTransaction`: permisos reconsultados, intención durable del actor, padre/cadena/versiones, elegibilidad y auditoría atómica. No se cambió el esquema ni se creó otra tabla/ledger. El reintento de una intención confirmada recupera su ID incluso si cambiaron las coincidencias; otro payload con esa intención sigue siendo conflicto. No se promete idempotencia para una nueva intención deliberada.

Después del commit, `recoverContextualPlace` recupera por UUID bajo el contexto autorizado y produce la versión de cadena vigente. No usa la versión de ficha como versión de selección. Si la ficha está inactiva, el contexto cambió o falla la consulta, la ficha permanece creada y el formulario de alta queda en modo de recuperación, sin ofrecer otra alta. El botón «Volver a consultar la ficha creada» solo consulta. Un rechazo de transporte antes de recibir confirmación conserva datos/intención; no reenvía automáticamente. El usuario puede reintentar la misma intención, protegida por el ledger existente.

El éxito informa **«Lugar creado y seleccionado; la convocatoria o reunión todavía no se guardó»**, o su equivalente para ficha hija. No hay confirmación de guardado del formulario original ni `router.refresh`/navegación implícita. Descartar el original no elimina la ficha independiente. No se actualizan series, destinos, fotos, cupos, estados, inscripciones, asistencia ni notificaciones como efecto del alta.

## Evidencia ejecutada

- 27 controles SQL nuevos (`place-contextual`): permisos/capacidad, revisión sin escritura/cancelación, contexto inválido, errores independientes, token inválido, homónimos, cambio de coincidencias, simultaneidad, recuperación de respuesta perdida por misma intención, payload cambiado, padre cambiado/inactivo, revocación, rollback de auditoría y ausencia de guardado de origen/correo.
- Regresiones reales: Lugares (51), buscador (11), editor de reuniones (21) y suite de autorización con llamadas directas a las cuatro acciones nuevas. Red externa prohibida/dobles existentes.
- Tres unitarias aisladas nuevas con múltiples entradas negativas para resultado de creación, revisión y opción recuperada. Sin base, red o credenciales.
- Tipos, lint, contratos (94 acciones/handlers inventariados), formato de la configuración cubierta por `format:check`, `git diff --check` y compilación protegida correctos. El chequeo de formato no se presenta como formateo exhaustivo de TS/JSX.
- CUA Chrome real: 1366×900 y 390×844; consumidores de la tabla, foco inicial/retorno, resumen de dos errores, corrección, descarte confirmado, cancelación sin alta, datos conservados, botones bloqueados y doble clic con demora artificial de 2500 ms. En una copia temporal de las acciones se rechazó la primera recuperación después de un commit SQL real y se verificó la recuperación posterior sin otra creación. Las modificaciones de fault injection nunca se aplicaron al código funcional.
- La revisión final detectó y corrigió el alcance visual perdido por el portal (verde/blanco/X sutil y radio compacto), sin CSS global público. Color computado principal `rgb(82,106,61)`, móvil sin desbordamiento y cero formularios anidados. Capturas/AX en la sesión CUA; no equivalen a lector hablado.
- Se corrigió un defecto previo reproducido de la serie con fotos: faltaba `o.ends::text` en la consulta `photoSources`, aunque se usaba al construir etiquetas. El consumidor real dejó de fallar y se probó su alta contextual.
- [Verificación SQL final ficticia](../tests/places-outings-visual/contextual-verification.json): seis altas independientes, cada una con un cambio; 28→34 lugares. Tres salidas y dos solicitudes originales conservadas y sin vínculos nuevos; cero reuniones, inscripciones y correos. Fotos originales 3+1 conservadas. Las fichas hijas/canceladas de prueba no se crearon. Los procesos/copia/clúster de ejecución se retiran al finalizar.

## Repetición y límites

```sh
source scripts/local-env.zsh
node tests/registry-import/run-local.mjs place-contextual places place-autocomplete meeting-editor authorization
node --test --import ./tests/unit/register.mjs tests/unit/contextual-place-result.test.mjs
npm run check
npm run lint
npm run test:contracts
npm run test:security:build
```

Para CUA: ejecutar `node tests/places-outings-visual/fixture.mjs`. Solo sobre esa copia, `node tests/places-outings-visual/contextual-checks.mjs faults` habilita demora/rechazo de recuperación. Después del recorrido, `... contextual-checks.mjs verify` comprueba el destino y guarda evidencia SQL ficticia. SIGTERM al proceso de la fixture retira copia, clúster y archivo activo. No cargar .env reales.

Pendientes independientes: archivo de foto realmente preparado atravesando este subflujo por CUA; matriz completa de alta/bloques/edición/reubicación, filtros y regreso multinivel; fallos de escritura por UI y todos los roles/viewports. El código conserva el DOM y SQL verifica las fotos existentes; eso no reemplaza aquella prueba de File en memoria. Homónimos y revocación están probados en SQL, no en toda su matriz visual. Escape durante pending no se logró observar antes de acabar la demora; cierre/botones disabled sí se observaron y la guarda de cancelación se conserva. Lectores hablados, dispositivos físicos, otros motores/zoom/forced-colors, CI remota e infraestructura no se completan por esta etapa.
