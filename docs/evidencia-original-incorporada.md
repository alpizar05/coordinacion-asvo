# Evidencia original incorporada al revisor y al anexo

## Resultado de la revisión completa

Implementación y verificación exclusivamente locales. Se leen los CSV y las fuentes FINAL; no se conecta a PostgreSQL, no se aplica una migración ni se importa. `aplicable=false`, `comparisonPerformed=false` y `reserveApplied=false` permanecen explícitos.

| Alcance | Resultado |
| --- | ---: |
| Convocatorias / salidas | 135 / 142 |
| Inscripciones principales / reserva | 531 / 398 |
| Informes | 139 |
| Revisiones principales / reserva | 2132 / 898 |
| Documentos totales | 4375 |
| Asignaciones originales documentadas | 857: 431 del inventario y 426 recuperadas |
| Lugares documentados en informe, sin formulario original | 40 |
| Lugares originales vacíos/no especificados | 32, conservados como desconocidos |
| Referencias de asignación sin evidencia disponible | 0 |
| Conflictos con inventario | 0 |
| Correspondencias de entidades / destinos terminales | 416 / 434, sin cambios |
| Nodos propuestos en anexo completo | 94 |

El único hallazgo documental previo se conserva: un antecedente excluido expresamente de altas independientes. No se promocionan las 398 inscripciones de reserva a salidas, no se acredita asistencia y no se modifica el estado de los informes.

## Implementación

- `scripts/recover-historical-place-evidence.py`: extractor local con biblioteca estándar de Python 3. Lee ZIP/XML de los dos FINAL con huellas contrastadas contra el manifiesto de fuentes. Usa referencias exactas, fila/timestamp/identificación para solicitudes y fila/exportación/referencia documental para informes. Admite sufijos de decisiones ya conciliadas sin reinterpretarlos. No lee narraciones para inferir lugares ni ejecuta macros/fórmulas.
- `lib/historical-review/original-place-evidence.mjs`: valida la evidencia suplementaria contra el paquete y cada inscripción, rechaza referencias/identidades/filas contradictorias, duplicados, tipos inválidos y rutas inseguras; construye el anexo de lugares asignados.
- `lib/historical-review/all-history.mjs`: mantiene el inventario existente y añade evidencia únicamente donde faltaba. Los informes derivados tienen `original=null`, `documentedReportPlace` separado y estado `LUGAR_DOCUMENTADO_EN_INFORME_DERIVADO`; no se presentan como formularios recuperados. El campo «otro» permanece documental y no genera destinos automáticamente.
- `scripts/review-historical-csv.mjs`: opciones explícitas `--assignment-evidence` y `--evidence-root`, solo con `--all-history`. Comprueba las huellas de las fuentes externas antes y después de la revisión. Sin esas opciones mantiene el modo anterior. Emite un anexo adicional sin habilitar aplicación.

El JSON suplementario es un artefacto de revisión local generado por el extractor, no una firma de autenticidad ni una entrada aprobada para el escritor archivístico. Las huellas comprueban correspondencia e integridad de archivos; no sustituyen la procedencia documental ni una autorización de importación. Si se cambia el contenido del artefacto debe regenerarse desde las fuentes, no editarse para evitar validaciones.

## Correspondencias y jerarquía

Se aplican las mismas reglas explícitas de `docs/anexos/decisiones-lugares-2026.json`. Conserva Cipancí bajo ACAT y separado de Abangares, Murciélago bajo Santa Rosa/ACG separado del archipiélago, Humane World for Animals como actividad y los destinos múltiples ya conciliados. Los literales originales se mantienen aunque una decisión corrija su correspondencia.

El anexo suma dos nodos documentales respecto de los 92 anteriores: `San José → Goicoechea → Parque Municipal Centenario, Guadalupe`. La ruta aparece directamente en cinco solicitudes recuperadas; San José ya existía. No es una inferencia de hospedaje o relato.

Se conservan los pendientes de catálogo: geografía como fichas o contexto (ahora incluyendo Goicoechea), agrupación de estaciones ASVO como padre organizativo o lugar, sede conjunta Instituto/Colegio y tipos/estado activo de las fichas. No se asignan UUID ni se aprueban altas. Estos pendientes no reabren hechos históricos conciliados.

## Repetición

Desde el repositorio, activar `source scripts/local-env.zsh`. Python 3 usa únicamente biblioteca estándar; Node es 26.13.1. Cada salida debe ser nueva y estar fuera del lote.

```sh
python3 -B scripts/recover-historical-place-evidence.py \
  --review .local-postgres/reviews/full-lot-assigned-places-2026-12-28-01/historia-completa.json \
  --sources-root .. \
  --manifest ../outputs/migracion-final-asvo-2026/consolidado/FUENTES-Y-HUELLAS.json \
  --authorization '../outputs/migracion-final-asvo-2026/consolidado/antecedentes/decisiones/Autorizacion inscripciones historicas derivadas de informes.json' \
  --output .local-postgres/reviews/evidencia-original-nueva.json

node scripts/review-historical-csv.mjs \
  --input ../outputs/migracion-final-asvo-2026/consolidado \
  --output .local-postgres/reviews/revision-recuperada-nueva \
  --namespace asvo-historico-2026 --extended --all-history \
  --place-decisions docs/anexos/decisiones-lugares-2026.json \
  --assignment-evidence .local-postgres/reviews/evidencia-original-nueva.json \
  --evidence-root ..
```

Para una preparación nueva sin la revisión anterior, ejecutar primero el mismo comando de revisión sin las dos opciones de evidencia suplementaria y usar su `historia-completa.json` en el extractor. Así se conservan las entradas originales y no se requiere editar el paquete.

## Artefactos y evidencia

Salida verificada privada: `.local-postgres/reviews/full-lot-recovered-2026-12-28-05/`. Contiene los artefactos previos y añade:

- `anexo-lugares-asignados.json`: candidatos, correspondencias y procedencias de solicitudes/informes, con huellas de paquete, decisiones y evidencia.
- `jerarquia-lugares-asignados.txt`: rutas completas de los 94 nodos.
- `historia-completa.json`, `lugares-asignados.json` y `lugares-asignados.csv`: asignaciones actualizadas y columna de lugar de informe diferenciada.

La extracción privada está en `.local-postgres/reviews/original-assignment-recovery-2026-12-28/evidence-v1.json`. Archivos de evidencia con identificadores fuera del repositorio y permisos 0600; carpetas de salida de revisión 0700. No se copian personas a documentación pública.

Dos ejecuciones completas produjeron los mismos 14 archivos byte a byte. Los 4375 documentos raw, identidades, correspondencias previas y hallazgos permanecen idénticos a la revisión anterior. Las fuentes CSV y Excel mantienen sus huellas. [Verificación resumida](verificacion-evidencia-original-incorporada.json).

Pruebas ejecutadas:

- Suite unitaria: 191/191, sin base ni red.
- Suite CLI de revisión: 14/14, bajo guardia de módulos/red externos.
- Selección final de pruebas de historia, evidencia, reserva y CLI: 27/27 después de los últimos ajustes.
- Python: dos pruebas con Excel ZIP/XML ficticios, identificación textual, UTF-8/multilínea, referencias exactas, sufijos de decisiones, rechazo de clave/huella incorrecta y sobrescritura.
- TypeScript, lint, formato y contratos: correctos.

Los fixtures temporales se eliminan al finalizar sus pruebas. No se ejecutaron SQL, integración de persistencia, compilación Next ni CUA: no cambió código de aplicación/UI y el alcance excluye bases y proveedores. La persistencia de esta evidencia ampliada y una comparación actual con destino no están verificadas por esta etapa. No habilita aplicación real ni publicación.

## Actualización: Parque Municipal Centenario unificado

Por confirmación explícita del usuario, los anteriores nodos 18 y 29 corresponden al mismo parque. La regla `CENTENARIO_GUADALUPE_UNIFICADO` vincula ambos literales a **San José → Goicoechea → Parque Municipal Centenario, Guadalupe**. La propuesta vigente pasa de 94 a **93 nodos**, sin cambiar los totales documentales ni los 32 desconocidos.

Los cinco originales de inscripción «San José — Goicoechea — Parque Municipal Centenario, Guadalupe» y las tres referencias de convocatoria/salida/informe «Parque Municipal Centenario, Guadalupe, Goicoechea» se conservan textualmente. Sus destinos comparten el mismo identificador de candidato. No se fusionan registros históricos ni se crean fichas en base.

Revisión completa repetida en `.local-postgres/reviews/full-lot-centenario-unified-01/`, usando el comando anterior con esa carpeta nueva como `--output` y las decisiones actualizadas. Los 4375 documentos raw, los totales, hallazgos e identidades se mantienen; fuentes intactas y `aplicable=false`. Pasaron 29 pruebas afectadas de evidencia, historia, decisiones y CLI, más TypeScript y lint. [Verificación](verificacion-centenario-unificado.json). La evidencia anterior de 94 nodos se conserva como historial de la propuesta previa.

Queda resuelta esta identidad; siguen pendientes las decisiones de catálogo sobre geografía, agrupación ASVO, sede educativa conjunta y clasificación/estado de fichas. Sin base, importación o publicación.

## Actualización: niveles geográficos como fichas padre

Por confirmación del usuario se cierra `CAT_GEOGRAFIA`: los niveles geográficos documentados se representarán como fichas padre del módulo de lugares. Se anota `catalogueRepresentation=ficha_padre_geografica` y `representationConfirmed=true` en **17 nodos** del árbol actual (seis provincias, diez niveles cantonales y San Juan de Chicuá). Incluye los cinco niveles omitidos por la antigua enumeración parcial de 12. No se inventan descendientes para una localidad sin hijos documentados.

La decisión vive en `catalogueDecisions`, separada de `pendingCatalogue`, y se incorpora a los anexos completo y conciliado. No implica aprobar tipos técnicos, vigencia o escrituras: los candidatos mantienen `catalogueApproved=false`, UUID vacío y `aplicable=false`. La jerarquía sigue teniendo **93 nodos** y las identidades de candidato no cambian.

Revisión completa actualizada en `.local-postgres/reviews/full-lot-geographic-parents-01/`, con el comando documentado y esa carpeta nueva como `--output`. Los 4375 documentos, asignaciones, correspondencias, desconocidos, hallazgos y fuentes permanecen intactos frente a la revisión con Centenario unificado. Pasaron 30 pruebas afectadas y comprobaciones de TypeScript y lint. [Verificación](verificacion-fichas-padre-geograficas.json).

Permanecen sin cambios únicamente `CAT_ESTACIONES`, `CAT_SEDE_EDUCATIVA` y `CAT_ALTAS`. No se accedió a bases ni proveedores, no se importó y no se publicó. Los apartados anteriores registran estados históricos de propuesta, no pendientes vigentes de geografía.

## Actualización: Estaciones de Conservación de ASVO como ficha padre

Por confirmación del usuario se cierra `CAT_ESTACIONES` y se incorpora a `catalogueDecisions`: **Estaciones de Conservación de ASVO será ficha padre** de Robles-Kaufman en Tortuguero, Playa Buena Vista y Playa Montezuma. Se conserva el literal documental original sin tilde en «Conservacion»; la decisión de representación no reescribe fuentes ni nombres.

El candidato padre tiene `catalogueRepresentation=ficha_padre_estaciones` y `representationConfirmed=true`. Mantiene `catalogueApproved=false` y UUID vacío. La propuesta conserva 93 nodos, las tres estaciones hijas y las 17 representaciones geográficas ya confirmadas. Solo siguen pendientes `CAT_SEDE_EDUCATIVA` y `CAT_ALTAS`.

Revisión completa repetida en `.local-postgres/reviews/full-lot-station-parent-01/`, con el comando documentado cambiando únicamente `--output` por esa carpeta nueva. Documentos raw, asignaciones, desconocidos, identidades, correspondencias y fuentes sin cambios. Pasaron 31 pruebas afectadas y TypeScript/lint. [Verificación](verificacion-padre-estaciones.json). No hubo base, importación, proveedores ni publicación. Las referencias previas a estaciones como pendiente describen estados históricos anteriores a esta confirmación.

## Actualización: Instituto y Colegio comparten sede

Por confirmación explícita del usuario se cierra `CAT_SEDE_EDUCATIVA`. Se conserva un único candidato bajo **San José → Moravia → Instituto de Psicopedagogía Integral y Colegio Isaac Martin**, marcado `catalogueRepresentation=sede_compartida`. `confirmedNames` conserva por separado «Instituto de Psicopedagogía Integral» y «Colegio Isaac Martin», además del literal conjunto original. No se infiere identidad jurídica compartida, no se divide ninguna salida y no se altera su historia.

La propuesta conserva 93 nodos, el padre ASVO y las 17 representaciones geográficas confirmadas. Solo queda `CAT_ALTAS`: aprobar clasificación y estado activo/inactivo de las fichas antes de cualquier creación autorizada. Los candidatos mantienen UUID vacío, `catalogueApproved=false` y `aplicable=false`.

Revisión completa repetida en `.local-postgres/reviews/full-lot-shared-venue-01/` usando el comando documentado con esa carpeta nueva como `--output`. Los documentos raw, asignaciones, correspondencias, desconocidos, identidades y fuentes permanecen intactos. Pasaron 32 pruebas afectadas, TypeScript y lint. [Verificación](verificacion-sede-educativa-compartida.json). Sin base, importación, publicación ni proveedores. Los pendientes de sede citados en apartados previos son antecedentes ya resueltos.

## Incorporación de tipos y estados confirmados al revisor

Las 93 clasificaciones y los 93 estados activos aprobados se incorporaron a `confirmedCatalogue` en el anexo de decisiones. El revisor valida tipos, booleanos, referencias y rutas únicas; el anexo completo exige cobertura exacta de los 93 candidatos. Los anexos completo y conciliado presentan `kind`, `active=true`, `classificationConfirmed=true`, `stateConfirmed=true` y `proposalOnly=true`. Los UUID permanecen vacíos y `catalogueApproved=false`: aprobación de metadatos de propuesta, no autorización de escritura ni comprobación de vigencia externa.

`pendingCatalogue` queda vacío. No se reabren las decisiones históricas ni se deduce vigencia. Los datos raw, asignaciones, correspondencias y totales son idénticos a la revisión previa. Los 32 lugares no especificados siguen desconocidos.

Revisión completa en `.local-postgres/reviews/full-lot-confirmed-catalogue-01/`, usando el comando documentado con esa carpeta nueva como `--output`. El anexo vigente es `anexo-lugares-asignados.json`; `historia-completa.json` incluye la misma propuesta. Los artefactos extendidos antiguos de diagnóstico del modelo operativo no son la aprobación del catálogo: sus advertencias sobre desconocidos o literal de unidad no reabren datos ni bloquean por sí solas la conservación archivística. La unidad literal ya se conserva en el modelo histórico sin convertirla en unidad operativa.

Pruebas: 71 de revisión histórica/CLI, tipos y lint correctos. Validación adicional del lote: 93 tipos/estados completos, fuentes intactas, cero pendientes de catálogo y documentos/asignaciones sin cambios. [Verificación](verificacion-catalogo-confirmado-revisor.json). Sin SQL, base real, importación o publicación.

### Pendientes reales después de esta revisión

- **Destino actual:** cotejar candidatos/personas/UUID y versiones con una instantánea autorizada vigente; esta ejecución fue solo de archivos y mantiene `comparisonPerformed=false`. No asumir que las fichas existen, faltan o están activas en la plataforma.
- **Persistencia de los nuevos metadatos:** comprobar/adaptar el contrato archivístico y su revisión de aplicación para estos tipos/estados confirmados con fixtures en base desechable, sin habilitar el escritor local para beta por extensión.
- **Aplicación real:** preparar plan concreto, respaldo y recuperación, verificar infraestructura y permisos, y obtener autorización explícita antes de crear/vincular lugares o importar historia.
- **Lectura del archivo histórico en el portal:** pendiente independiente de la importación; evitar mezclar documentos con asistencia o participaciones acreditadas.

No quedan confirmaciones pendientes sobre los nombres, jerarquía, clasificación o estado inicial de los 93 candidatos. `aplicable=false` y ausencia de escritura son deliberados hasta completar las etapas técnicas y autorizaciones anteriores.
