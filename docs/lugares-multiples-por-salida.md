# Múltiples lugares por salida — implementación local

Implementado y verificado con fixtures ficticios y PostgreSQL 18.7 desechable. No se consultó ni modificó la base real en esta etapa, no se leyó/importó el lote histórico real y no se publicó. Las [decisiones conciliadas](decisiones-lugares-historicos.md) permanecen vigentes.

## Comportamiento

Una salida puede asociar hasta **32 destinos distintos**. El límite es técnico, compartido entre validación y almacenamiento operativo; no deduce cuántos destinos tuvo una gira histórica. Una gira a cuatro centros sigue siendo una salida; la atención de dos sectores tampoco crea bloques o inscripciones adicionales. Cada destino conserva su propia cadena jerárquica: seleccionar un sector no agrega su parque y área como otros destinos.

El selector compartido permite buscar por nombre/ruta, marcar varias casillas, conservar selecciones entre búsquedas, retirar candidatos y elegir la **referencia para fotos y logística**. La selección reemplaza explícitamente el conjunto anterior y exige confirmación del vínculo/texto. Conservar mantiene todos los destinos; etiqueta personalizada mantiene el conjunto; retirar asociación lo desvincula completo y conserva el texto libre. Para reemplazar el conjunto se seleccionan nuevamente sus destinos y versiones actuales; no se presentan copias antiguas como selecciones vigentes del catálogo.

Cambiar referencia o retirar un candidato traslada el foco a la lista seleccionada o, si queda vacía, al buscador. El feedback compartido mantiene errores, resumen navegable y prioridad del foco. El formulario padre bloquea selección, referencia, retirada, cierre/descarte y guardado durante pending. No cambia el menú/panel ni el contrato de éxito del editor.

El picker se reutiliza en creación, nuevo bloque, edición individual/bloque y datos comunes. Las copias completas heredan mediante el grupo `location`; los overrides y el alcance explícito existentes siguen vigentes. Cambiar nombre/padre/estado de una ficha no reescribe las copias aprobadas. Nuevas selecciones o destinos añadidos por herencia/creación se autorizan y comprueban en servidor; se revalida la cadena y su versión de **cada** destino. Correcciones ajenas pueden conservar una asociación antigua aunque el lugar esté ahora inactivo.

Coordinación muestra todas las rutas/versiones. PDP y resumen privado del 70 muestran todos los destinos cuando hay más de uno, mediante un componente mínimo sin actor, contactos, notas o consulta del catálogo. La salida de un solo destino y los formularios antiguos sin el nuevo control mantienen compatibilidad.

## Representación y migración

[0011_multiple_place_destinations.sql](../migrations/0011_multiple_place_destinations.sql) es una migración nueva; 0001–0010 no se modifican. Depende de 0010, que sigue sin aplicar en la base real. Ningún módulo de aplicación ejecuta migraciones al importar, iniciar o compilar.

- `place_id` y el snapshot raíz permanecen como referencia compatible de los flujos existentes. El snapshot puede añadir `destinations`, una lista de snapshots terminales adicionales, sin recursión, duplicados o reconstrucción desde texto.
- El JSON aprobado es la fuente de verdad, no una asociación editable por dos caminos. `outings_place_destinations` y `requests_place_destinations` son índices relacionales derivados con FK para **todos** los terminales, posición única y protección contra edición directa. Triggers los sincronizan en la misma transacción que la copia raíz. No se pueden borrar fichas referenciadas solo como destino adicional.
- El backfill deriva esos índices sin editar las filas originales, sus versiones o snapshots; admite también copias con destinos adicionales. Se conserva la fuente de migraciones numeradas, checksums, bloqueo y transacción del ejecutor existente.
- `placeGroupVersion` y las versiones del editor incluyen el conjunto. Preflight y confirmación revalidan todas las cadenas; un fallo revierte el conjunto y su auditoría. No se cambian permisos, estados, cupos, espera o notificaciones.
- `asvo_history.place_matches` permite varios `place_id` por registro/campo/correspondencia, con unicidad por destino y las mismas FKs/inmutabilidad. La selección local sigue explícita, por identificación de correspondencia y UUID; no interpreta automáticamente puntos y coma. El servicio ordena la selección de manera estable, rechaza pares duplicados y limita a 32 por campo. Una selección distinta exige otra revisión; el reintento idéntico conserva idempotencia.

El escritor histórico sigue siendo exclusivamente local desechable. No se añadió un comando de aplicación real ni una opción para omitir su guard.

## Fotos, logística y decisiones del lote

La referencia elegida mantiene el alcance autorizado anterior de galería e incorporación de logística. No se mezclan automáticamente transporte, alimentación, hospedaje ni fotos de varios lugares. Elegir orígenes adicionales para un mismo campo logístico o galería requiere diseño explícito posterior; asociar varios destinos ya conserva sus identidades sin inventar esas combinaciones.

La multiplicidad está disponible tanto en la operación como en correspondencias archivísticas explícitas. No se ejecutó una transformación del anexo real de 77 nodos ni de sus 416 vínculos. Ese anexo mecánico anterior no constituye una lista de altas aprobada. En la siguiente revisión de correspondencias deben aplicarse las decisiones cerradas:

- Humane World for Animals es actividad; el destino es Tortuguero pueblo, distinto del parque.
- Cuatro centros educativos son varios sitios de una sola salida.
- Prusia y Cráteres son dos sectores de una salida; no inventar distribución individual o asistencia.
- Cipancí depende de ACAT; no crear un padre con dos áreas concatenadas.

No se cambiaron originales, agrupaciones, periodos, personas, pólizas, responsables o marcas previas para adaptar datos al modelo.

## Evidencia nueva

- **173 unitarias**, incluidas conservación de snapshots múltiples, DTO mínimo, entradas malformadas/duplicadas/límites y el grupo real de casillas repetidas.
- **11 suites SQL locales correctas**: place-associations (48 controles), historical-archive (66), schema-migrations, place-information (34), place-photos (35, Graph simulado), outing-editor, outing-forms, manual-series-contracts, legacy-operation-contracts, authorization y brief-contracts.
- Migración sobre base vacía y base anterior ficticia: filas/snapshots previos intactos, índice de destino único creado sin actualizar la salida, segunda ejecución sin cambios; regresiones de adopción compatible/incompatible, checksum, fallo intermedio y concurrencia.
- Asociación de cuatro sitios en una salida, dos terminales hermanos, herencia de varios periodos, overrides/alcance común, etiqueta/desvinculación, cambios de catálogo congelados, conflicto de destino adicional, permiso insuficiente, FK, índices no editables, destino adicional inactivo y dos ediciones simultáneas con una sola versión confirmada.
- Archivo local con cuatro correspondencias sobre un mismo campo, selección permutada estable, duplicado rechazado, una salida preservada, replay y tablas públicas intactas.
- **CUA real en editor individual**, desktop 1440×900 y celular 390×844: búsqueda, casillas (incluido Espacio), error de confirmación y resumen, foco/ARIA, selección conservada, elección de referencia, pending bloqueado, reintento y guardado. Sin desbordamiento horizontal observado. Dos destinos guardados en desktop y cuatro en móvil.
- **SQL posterior a CUA**, contra el clúster temporal y versión/destino comprobados: cuatro destinos, referencia «Sitio ficticio 05», las mismas tres salidas del fixture, cero inscripciones y correos. Es persistencia ficticia real; no solo un callback UI simulado.
- TypeScript, lint, formato, contratos, nueve pruebas locales de CI y build aislado de producción correctos, sin entorno real/proveedores. Once pruebas de archivos/CLI conservan el revisor puro sin SQL o red.

Evidencia privada reproducible en `.local-postgres/reviews/multiple-places-*.log` y `multiple-places-visual/` (capturas, DOM y `persistence.json`). Se reutilizó `tests/places-outings-visual/fixture.mjs`; se actualizó únicamente su copia temporal durante HMR. Copia, servidor, bases y clústeres de ejecución retirados al finalizar.

### Hallazgo corregido en navegador

El validador escalar rechazaba dos casillas `placeCandidate` como control repetido. Se reconoce ahora como grupo UI repetible; el payload autoritativo `placeId`/`placeVersion`/`placeDestinations` continúa validándose en ejecución y servidor. Se añadieron una unitaria y el control UI repetido en SQL para evitar reproducir el defecto. No se debilitó ninguna regla de identidad, permiso o versión.

## Repetir las comprobaciones

```zsh
source scripts/local-env.zsh
npm run check
npm run lint
npm run format:check
npm run test:unit
npm run test:contracts
npm run test:historical:review
npm run test:ci
node tests/registry-import/run-local.mjs place-associations historical-archive schema-migrations place-information place-photos outing-editor outing-forms manual-series-contracts legacy-operation-contracts authorization brief-contracts
npm run test:security:build
```

El runner crea PostgreSQL/base temporales y comprueba el destino antes de escribir, sin cargar `.env.local` ni `.env.production.local`. Puede requerir permiso del sandbox para memoria compartida y sockets locales. No ejecutar `db:migrate` contra la base persistente o real como parte de estas pruebas.

## Pendientes independientes

- Revisión explícita del anexo real contra las decisiones conciliadas, sin reabrir hechos confirmados ni importar.
- Matriz visual de los demás consumidores (creación/bloque/serie, PDP y vista del 70): no se completa por compartir picker o por pasar el build/SQL. La evidencia CUA nueva es del editor individual.
- Rechazo de persistencia/conexión, interacción con archivos y navegación multinivel no se volvieron a reproducir visualmente en esta etapa; existen regresiones de servicio, sin extrapolarlas a CUA.
- Lectores hablados, dispositivos físicos, otros motores, zoom/forced-colors, CI remota e infraestructura siguen separados.
- Privilegios/retención, respaldo y autorización de 0010/0011 y aplicación reales. No se habilitaron con esta implementación local.
