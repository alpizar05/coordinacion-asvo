# Información y logística de Lugares — etapa 5 local

Implementación local de revisión y copia explícita hacia convocatorias, salidas y datos comunes de series. **Sin beta, publicación, proveedores reales ni migración histórica.** El lote histórico no se abrió ni se ejecutaron sus comandos. Los cambios locales anteriores se conservaron. No se modificaron AGENTS.md, permisos reales, configuración de proveedores ni migraciones anteriores.

## Alcance y datos públicos

Se reutilizan campos ya existentes. No se crea otro formulario público ni una ficha paralela de logística:

| Origen permitido de places.fields | Destino aprobado | Regla |
| --- | --- | --- |
| description **o** access | logistics (otras indicaciones públicas) | Alternativas expresas, un origen por destino. No concatenar ni reemplazar al revisar. |
| equipment | requirements | Recomendaciones/equipo del campo existente; no se inventa otro campo de recomendaciones. |
| transport | transport_details | Información habitual, sin deducir vehículos disponibles, horarios ni espacios. |
| food | food_details | Condiciones habituales, sin deducir comidas ofrecidas para el periodo. |
| lodging | lodging_details | Condiciones habituales, sin deducir disponibilidad/reservas/cupo. |

Se muestran los valores actuales al revisar y el texto propuesto, lugar/superior concreto, ruta y versión. **Ningún origen se selecciona por defecto.** Se puede escoger un superior distinto para cada destino. Un valor null se presenta como Desconocido y no es seleccionable. Desconocido no es texto vacío verificado ni permiso de borrar. «No incorporar» deja el texto preparado por la persona sin cambios. «Dejar vacío intencionalmente» necesita selección y aprobación expresas: se guarda como operación clear, sin atribuir una fuente falsa. El catálogo actual normaliza blancos a desconocido; no se le agregó otro significado ni una nueva propiedad de borrado.

Los seis orígenes constituyen la allowlist pública **de esta operación**, con aprobación explícita de su publicación antes de preparar. No se declaró público el catálogo completo: `internalNotes`, `technicalDescription`, dirección/coordenadas, organización, fuente documental, contactos e historial nunca forman parte del DTO de revisión. No se incorporan instrucciones restringidas en un campo público. La decisión institucional general D02 para datos sensibles/contactos/coordenadas continúa pendiente; esta implementación no la extiende por analogía.

Pertenencia jerárquica no implica herencia de campos. La UI lista cada fuente propia, incluyendo desconocidos; no usa el superior más cercano ni mezcla textos. Seleccionar un lugar por sí solo no copia logística. Los textos manuales y campos desmarcados permanecen. La persona puede retirar la selección de copia y conservar sus textos como personalización; esa acción no deshace automáticamente lo ya preparado en el formulario.

## Modelo, precedencia y conservación

[Migración 0008](../../migrations/0008_place_information.sql) añade `place_information` JSONB con default `{}` y CHECK de objeto a requests/outings. Solo se aplicó en PostgreSQL desechable. **No rellena desde catálogo, no cambia textos, overrides ni snapshots existentes y no genera mensajes.** Prueba de adopción compara las columnas anteriores y exige procedencia vacía en todas las filas anteriores. `0006`/`0007` y sus checksums se conservan.

La copia por campo guarda valor aprobado, operación copy/clear, fuente ID/nombre/versión/campo, lugar de referencia y ruta completa con versiones, responsable y momento de incorporación. La información del maestro no se almacena completa. Se valida en ejecución al leer y escribir; una procedencia inválida produce conflicto general, sin reconstrucción por nombres. Al modificar manualmente el valor se retira únicamente su procedencia de copia; la auditoría conserva antes/después. Las copias anteriores no se reescriben si cambia el catálogo, el nombre, la cadena o el estado activo.

Precedencia conservada:

1. Fuente concreta elegida del lugar o de un superior.
2. Copia aprobada de datos comunes en requests.outing_defaults y requests.place_information.
3. Valor efectivo materializado y procedencia en outings, con personalización mediante **outing_overrides**.

Se extendió `commonOutingFields` a los tres campos logísticos existentes; no se creó un mecanismo paralelo de herencia. El editor individual sigue siendo directo. En series se puede personalizar/restaurar cada campo. Restaurar usa el valor y la procedencia comunes **guardados**, no la ficha viva. La creación multiperiodo conserva la misma copia aprobada para los periodos; un nuevo bloque conserva la procedencia de sus textos de fuente solo si esos textos coinciden, sin afirmar una revisión vigente del catálogo.

**Compatibilidad de condiciones antiguas:** antes transporte/alimentación/hospedaje eran propios del bloque. Si la request no tiene esa clave común, el editor conserva ese carácter. Al introducir por primera vez una clave común mediante una actualización confirmada, se añaden sus marcadores de propiedad a los bloques anteriores que no los tenían, incluidos cerrados, sin cambiar sus textos/procedencia. Esto impide que una edición posterior los convierta silenciosamente en heredados. Esa preservación de propiedad se audita con campo e IDs de bloques. Un bloque que antes era propio debe optar expresamente por Usar dato general; el mensaje de alcance explica la diferencia. Los bloques nuevos con claves comunes participan en la herencia desde su creación. No se deduce propiedad según si el texto está vacío. Las requests sin outing_defaults y los consumidores compatibles que omiten estos controles conservan los valores anteriores; no se interpreta una omisión como borrado.

El alcance común sigue siendo el existente: campos seleccionados, inventario y versión de bloques, permiso sobre todos y confirmación final. Solo editables que heredan reciben textos/procedencia. Personalizaciones y textos de cerrados no se sobrescriben. La preservación de propiedad anterior es una actualización de metadata explícitamente documentada, no una aplicación de texto a cerrados.

## Fronteras, concurrencia y efectos

- [place-information.ts](../../lib/place-information.ts): destinos/orígenes permitidos, contrato acotado, validación de selección/procedencia. Hasta cinco destinos y 10 000 caracteres para la selección; controles repetidos, File, JSON malformado, claves extra, campos internos, versiones y aprobación inválidas se rechazan.
- [outing-place-information.ts](../../lib/outing-place-information.ts): consulta mínima y resolución/escritura con validación de permisos, campos en alcance, ID vinculado, cadena activa, fuentes y versiones. No inicializa escritores ni hace IO al importar.
- `loadOutingPlaceInformation`: Server Action pequeña autenticada; la consulta reconstruye el contexto autorizado del recurso. Unidad no obtiene acceso al maestro ni a notas por poder reutilizar datos en su salida.
- `OutingPlaceInformation`: preparación client-side, dentro de los formularios existentes; no guarda por su cuenta ni toca archivos. Mantiene elección/datos ante errores y bloquea sus controles durante consultas/guardado. La confirmación temporal del padre sigue reservada al éxito del guardado.

Se mantiene el orden de bloqueos de etapa 4: recurso según flujo existente → grants compartidos → catálogo compartido. Se releen permisos al confirmar; cada origen seleccionado pertenece a la cadena revisada. Su token cubre IDs, padres, versiones y actividad. Cambiar un origen, un superior o la cadena causa error general y revisión explícita; nunca sustituye por la ficha más reciente. Desvincular y simultáneamente intentar copiar del vínculo anterior se rechaza atómicamente. Datos, fotos y elecciones permanecen para revisar; no hay reenvío automático.

Preflight y confirmación del pipeline de fotos comparan también el token de información. Graph sigue fuera de las transacciones con bloqueos. Texto, copia, auditoría y demás cambios se confirman en la misma transacción. Errores independientes de textos modificados se devuelven juntos por campo. Permisos/concurrencia/conexión son generales. No se modifican cupos, FIFO, estados, pólizas, asistencia, informes, notificaciones o la configuración del worker. La copia no encola mensajes.

Un lugar inactivo conserva sus copias anteriores. Se permite corregir otros campos de la salida sin reactivarlo. La revisión vigente para incorporar datos nuevos explica la indisponibilidad; no actualiza el snapshot histórico. Retirar procedencia mediante una personalización no declara el origen verificado de nuevo.

## Presentaciones y privacidad

Información/Logística de Coordinación, PDP y guía del 70 usan los **textos efectivos existentes**, sin JOIN al maestro vivo. Resumen incorpora un desglose opcional de las tres condiciones en Próximas salidas, usando la consulta autorizada actual; transporte de participantes y espacios ofrecidos siguen calculándose de inscripciones confirmadas, nunca de instalaciones del lugar.

PDP/catalogo/colecciones y `outingBrief` mantienen sus proyecciones explícitas. No reciben `place_information`, responsables de incorporación ni la ficha interna. No se modifica la caché, fotos o sus endpoints. Las observaciones CUA de HTML de PDP y guía privada no encontraron la nota interna centinela ni la clave de procedencia; esto cubre esas respuestas concretas, no una certificación global de privacidad de la plataforma.

## Evidencia ejecutada

Runtime activado con scripts/local-env.zsh: **Node 26.13.1, npm 11.7.0, PostgreSQL 18.7**. Destinos comprobados antes de escrituras. [Registro de verificación](../../tests/places-logistics-visual/verification.json) y [persistencia CUA](../../tests/places-logistics-visual/persistence.json).

| Método | Resultado / alcance |
| --- | --- |
| Tipos / lint / formato configurado / contratos | Correctos. Contratos: 13 barreras server-only, 15 servicios, 80 entrypoints inventariados. No se instalaron dependencias. |
| Unitarias | **147 correctas**, cuatro nuevas: selección/consentimiento, campos desconocidos/malformados, procedencia/vacíos y compatibilidad de propiedad. Sin afirmar cobertura global. |
| SQL nuevo | **34 comprobaciones** en place-information: tres niveles, solo origen propio, no copia por asociación, DTO privado, permisos, copias multiperiodo, versiones/cadena, preflight/commit, personalizado/restauración, alcance/cerrados, legado, clear/desconocido, varios errores, desvinculación incompatible, 70/auditoría/ausencia de mensajes. |
| Regresión SQL | 30 casos de asociación de etapa 4; editor, formularios, fotos con Graph simulado, Resumen, contratos de enlaces 70, gestión compatible y migraciones/adopción/fallo/checksum/concurrencia. Destinos y fixtures retirados. |
| Autorización | Suite de acciones reales con sesión simulada; la nueva revisión se llama directamente sin sesión/admin sin Coordinación/unidad ajena, además del control SQL específico. No modifica permisos para hacer pasar fixtures. |
| Build | Compilación Next/Webpack y HTTP de seguridad en copia aislada, sin env real, DB de app ni proveedores; comprobación de rechazo server-only. |

### CUA nuevo, consumidores reales y commits ficticios

Copia temporal de app/lib sin env reales, PostgreSQL 55530 y Next 3048 con red externa bloqueada. Dos requests, tres salidas, 28 lugares y tres imágenes sintéticas. Acciones de aplicación y SQL reales, sin decorar resultados como éxitos ficticios.

- Desktop inicial **1280px** efectivos (se solicitó 1366 antes de crear tab, pero se midió 1280), regresión final **1366×900** medidos: revisión de cadena, elección de acceso del parque y transporte del área; cambio posterior incompatible, error de Transporte con resumen, `aria-invalid`/`aria-describedby`, foco en el campo, datos/selección conservados; reintento con propuesta y guardado. Se observó pending con controles deshabilitados y se ejercitó doble clic, sin acreditar una medición independiente del número de peticiones HTTP. La corrección programática al preparar se repitió y el error desapareció sin borrar los demás datos.
- Celular **390×844** medidos: selector de secciones, consulta, propuesta de alimentación del área, confirmación por teclado (Espacio), preparación, guardado y regreso a pestaña Logística. `scrollWidth=390` en las vistas observadas. Cambio común de hospedaje desde el sector: preparación marca únicamente su campo, revisión de bloques y confirmación; guardado real en los dos bloques. Las otras condiciones comunes permanecen vacías.
- PDP y guía del 70 en celular muestran los mismos textos aprobados, sin la nota interna centinela ni metadata de copia en HTML. El enlace del 70 es exclusivamente ficticio. El primer token de fixture tenía longitud inválida y la aplicación lo rechazó correctamente; se corrigió **el fixture**, sin cambiar autorización ni validación del producto.
- Estado SQL al cerrar: 2 requests, 3 outings, 3 fotos activas, **cero mensajes demo/outbox**. Se comprobaron las fuentes distintas de acceso/transporte, alimentación individual y hospedaje en ambos bloques. Sin nuevas salidas creadas por revisar/preparar. El segundo ensayo de error se descartó, sin otro commit atribuido.

El primer acceso CUA agotó timeout aunque el tab ya estaba cargado; se recuperó la pestaña existente con su API. Se restauró viewport y se cerró solamente la pestaña de prueba. La copia/clúster y active.json se retiraron. Los logs omiten rutas de enlaces privados ficticios innecesarias.

Durante SQL se corrigió una conexión de prueba que mantenía el proceso abierto después de las aserciones y se completó la fecha límite del registro sintético usado para simular un bloque antiguo. No se relajaron validaciones. También se corrigió el fallback que admitía el vínculo anterior tras desvincular y se añadió su prueba; la agrupación de varios errores por campo se verificó en SQL después de CUA, sin presentarla como nueva verificación visual.

## Repetir, límites y continuación

```sh
source scripts/local-env.zsh
npm run check
npm run lint
npm run format:check
npm run test:unit
npm run test:contracts
npm run test:places:logistics
npm run test:security:build
# Solo copia temporal / clúster ficticio para CUA:
npm run test:places:logistics:visual
# http://localhost:3048/audit/places                 individual
# http://localhost:3048/audit/places?target=series   común
# http://localhost:3048/audit/places?target=new      alta
# Ctrl+C; esperar limpieza confirmada.
```

El helper tests/places-logistics-visual/state.mjs verifica host/puerto/directorio/versión del fixture. `evidence` exige haber realizado los recorridos anteriores; `refresh` solo actualiza los tres archivos UI enumerados de la copia y el enlace ficticio. No acepta destinos de producción ni es herramienta de migración.

Pendientes separados: CUA completa de alta/nuevo bloque, overrides/restauración, borrado intencional, conflictos de catálogo y archivos preparados en todos los roles/viewports; desglose nuevo de Próximas salidas con consumidor real en navegador (la consulta tiene regresión SQL); contexto multinivel/scroll exhaustivo; fallos prolongados/red y varias correcciones simultáneas por UI; lectores hablados, dispositivos físicos, otros motores, zoom/forced-colors/320px y CI remota. La prueba con Graph simulado conserva el pipeline y sus conflictos; no acredita cargas reales ni todas las combinaciones de logística+fotos en CUA. No se declara accesibilidad integral.

Fotos del maestro/protección de referencias (etapa 6), funcionarios (7), revisión global (8), retención e infraestructura permanecen pendientes. No se añadió una política institucional de publicación de campos sensibles. Para publicar en otro momento se necesitará autorización y coordinar código/migraciones 0006–0008; no se ejecutaron en la base persistente, beta o producción. La migración histórica continúa **PAUSADA**.

## Continuación

La [etapa 6 de fotos](fotografias.md) se implementó localmente después de este informe. Conserva las limitaciones de la matriz logística; no habilita contactos, infraestructura o publicación.
