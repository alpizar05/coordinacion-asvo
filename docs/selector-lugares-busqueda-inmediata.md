# Búsqueda inmediata compartida de Lugares — etapa 1 local

Estado histórico de esta etapa: implementación y verificación local, sin publicación, migraciones ni cambios reales en esa ejecución. Posteriormente se publicaron ambas etapas y se verificó búsqueda/apertura desde Nueva convocatoria en producción, sin guardados: [registro y controles pendientes](verificacion-produccion-selectores-lugares.md). La creación contextual se documenta en la etapa 2. Migración histórica y funcionarios/contactos continúan en pausa.

## Consumidores y contrato

| Consumidor | Integración |
| --- | --- |
| OutingPlacePicker: nueva convocatoria, bloque, edición individual/bloque y datos comunes | Componente compartido; mantiene múltiples destinos, versiones, confirmación y modos de vínculo/texto. |
| MeetingEditor: crear/editar/corregir reunión | Selector compartido; conserva modalidad, texto libre y referencia/versiones. |
| ParentPicker: crear/editar Lugar | Selector compartido; mantiene carga de cadena/versiones y autorización general. El servidor conserva la prevención de ciclos. |

`app/coordinacion/place-autocomplete.tsx` separa consulta de selección confirmada. Debounce de 250 ms, páginas de 25, etiquetas con ruta, resultados vacíos/fallo/reintento diferenciados. Cada cambio de consulta, página, alcance, cierre o desmontaje invalida respuestas anteriores. La consulta no crea fichas ni vincula por similitud. Flechas y Enter seleccionan; Escape cierra la lista y Tab no selecciona. Combobox/listbox, controles asociados y descendiente activo solo mientras existe. Desplegable anclado con altura limitada y ajuste de palabras largas.

`selectPlaces` conserva autorización contextual y cadenas activas; añade paginación y coincidencias por nombre/ruta sin distinción de tildes españolas o mayúsculas. Orden exacto, prefijo y resto, con UUID como desempate. `listPlaces` permite también buscar por antecesores y prioriza nombre exacto/prefijo. No requiere extensión PostgreSQL. Los parámetros nuevos tienen valores predeterminados compatibles. El límite de 25 puede ofrecer una página adicional vacía cuando el total es múltiplo exacto; no oculta resultados.

## Evidencia ejecutada

- Node 26.13.1, PostgreSQL 18.7 local desechable; runner protegido por verificación de destino.
- Nueva integración `place-autocomplete`: 11 comprobaciones SQL reales de tildes, mayúsculas, páginas, ranking, rutas, cadena inactiva, unidad autorizada/ajena, sesión ausente, página inválida y ausencia de registros de negocio/correo.
- Regresiones: place-associations (51), meetings (54), meeting-editor (21). Contratos completos y build aislado de seguridad correctos. Tipos, lint y formato correctos en el cierre; nueva integración repetida después del ajuste final de ranking.
- CUA con consumidores reales y PostgreSQL ficticio: edición de convocatoria, búsqueda `rio`, selección por teclado, selección múltiple y conservación del texto; creación de Lugar, consulta `area`, prioridad del padre y selección sin guardar. Viewports 390×844 y 1366×900. Escape cierra resultados. Revisión final del desplegable anclado y corrección ARIA. Ningún formulario enviado. Verificación SQL final: 28 lugares, 3 salidas, 2 solicitudes de fixture; cero reuniones, inscripciones, cambios de lugares o correos. Evidencia reproducible: `tests/places-outings-visual/autocomplete-verification.json`. Copia y clúster retirados.
- La preparación/selección UI no se presenta como persistencia de un formulario. Las consultas SQL de integración sí se ejecutaron contra el clúster ficticio.

## Límites y seguimiento

La inspección de consumidores y la reutilización no completan su matriz visual. La etapa 2 aporta CUA local representativa de reuniones/series y la revisión remota posterior cubre Nueva convocatoria sin guardados; ver [alcance y límites](verificacion-produccion-selectores-lugares.md). Pendientes: variantes no cubiertas y matriz completa de reuniones/series/alta/bloque; retrasos y fallos de red controlados, respuestas fuera de orden por UI, paginación por UI y conservación de archivos tras errores de guardado de cada consumidor. La invalidación tiene revisión estática; no se declara prueba visual exhaustiva. Lectores hablados, dispositivos físicos, otros motores/zoom y CI remota siguen separados. No se modificó creación contextual, fotografías, permisos, cupos, auditoría, notificaciones o herencia.

## Repetición

```sh
source scripts/local-env.zsh
node tests/registry-import/run-local.mjs place-autocomplete place-associations meetings meeting-editor
npm run check
npm run lint
npm run test:contracts
npm run test:security:build
```

La fixture visual existente `node tests/places-outings-visual/fixture.mjs` levanta copia y clúster ficticios en localhost:3047, bloquea red externa y se retira con SIGTERM. No cargar archivos de entorno reales.
