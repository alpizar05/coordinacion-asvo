# Aclaraciones confirmadas: lugares y salidas con varios destinos

Fuente: instrucciones explícitas del usuario en esta conversación, posteriores a la comparación de solo lectura. Registro documental local; sin modificar lote, código funcional o base. No autoriza crear fichas, importar o publicar.

## Decisiones cerradas

1. **Apoyo a Humane World for Animals es una actividad.** Su lugar fue **Tortuguero (pueblo)**. No crear una ficha de lugar para la actividad. Conservar el literal original y la actividad como evidencia; las variantes documentales pueden representar el mismo lugar según esta confirmación, sin confundir el pueblo con el Parque Nacional Tortuguero.
2. **Una salida puede tener múltiples lugares.** No duplicar ni separar la salida para adaptar sus destinos a una relación singular.
   - Los cuatro centros educativos corresponden a una misma salida/gira con múltiples lugares. No crear una ficha colectiva denominada con los cuatro centros. Las identidades/nombres y ubicaciones de cada centro se deben recuperar de la documentación conciliada, sin volver a preguntar hechos ya confirmados; solo registrar lo realmente ausente para el catálogo.
   - **Prusia y Cráteres** fueron dos sectores atendidos en una misma salida. El grupo se dividió. No crear un sector «Prusia; Cráteres», ni reducir el vínculo a Prusia. No inferir a qué sector fue cada persona o acreditar asistencia individual si esa distribución no está documentada.
3. **Cipancí pertenece al Área de Conservación Arenal Tempisque (ACAT).** Vincular la propuesta del refugio con ese padre. No crear el padre combinado «Área de Conservación Arenal Tempisque; Área de Conservación Tempisque». El usuario escribió «Copanci» al confirmar; se refiere al candidato Cipancí presentado, sin instrucción de renombrarlo.

## Corrección de la presentación anterior

El árbol de 77 nodos provenía de la segmentación mecánica de literales, **no de un catálogo semántico aprobado**. Su cantidad no es el objetivo de altas: debe recalcularse después de aplicar decisiones a la propuesta. Los JSON/CSV de comparación conservan su valor de instantánea anterior y no se sobrescriben como si ya incorporaran estas aclaraciones.

La confirmación de las agrupaciones/salidas del lote no está pendiente por faltar soporte técnico para varios lugares. Se debe adaptar la representación, no dividir salidas conciliadas ni reabrir decisiones cerradas. Las solicitudes de reconfirmación de actividad/destino múltiple de la presentación anterior quedan sustituidas por las decisiones de este documento.

## Fuente conciliada utilizada

La entrada fue `outputs/migracion-final-asvo-2026/consolidado` del workspace superior, consolidada el 25/12/2026, con sus siete CSV, reserva, antecedentes y decisiones. `FICHA-DEL-LOTE.txt` dice que incorpora las fuentes y decisiones recibidas en la conversación; su punto 14 indica no reabrir los 73/96 vínculos resueltos. `INFORME-DE-REVISION.md` conserva agrupaciones y desconocidos; la reserva final deja 531 inscripciones principales y 398 reservadas. No se accedió al otro chat directamente.

La revisión de los documentos de decisiones incluye `Correcciones confirmadas Quepos junio 2026.json`, que ya identifica una única salida de Quepos con periodo confirmado. La falta de una tabla de correspondencias de lugares no deshace esa conciliación. La búsqueda puntual de decisiones no demuestra ausencia de evidencia en todos los relatos/antecedentes: antes de pedir otro dato, debe trazarse el caso a sus fuentes específicas.

## Trabajo técnico pendiente, sin implementar aquí

- Diseñar asociación múltiple de salida y lugares, distinguiendo destinos hermanos de antecesores en una ruta y lugar convocado de lugar visitado.
- Revisar contratos/revisor, `terminalCandidateRef` singular, correspondencias archivísticas y relación operativa actual antes de proponer migraciones. Mantener compatibilidad del destino único, jerarquía y snapshots/versiones; no insertar varias identidades en un campo singular.
- Mantener actividad separada de identidad de lugar; conservar originales, fuentes y decisiones como trazabilidad.
- Revisar el anexo contra decisiones conciliadas **antes** de presentar pendientes al usuario. Distinguir dato histórico cerrado, dato de ficha maestra no documentado e incompatibilidad técnica.
- Conservar una sola salida y sus inscripciones/informes en casos multisitio, sin inventar itinerarios, distribución de participantes o asistencia.

No se diseñó todavía el esquema final de destinos múltiples ni se ejecutaron pruebas de esa funcionalidad. La comparación previa sigue siendo puntual; ninguna de estas decisiones autoriza escrituras.

## Implementación local posterior

El [soporte múltiple](lugares-multiples-por-salida.md) está implementado y verificado localmente en operación y correspondencias archivísticas. No se transformó el anexo real ni se crearon fichas del lote. Los pendientes técnicos anteriores se acotan según ese informe; las decisiones de este documento permanecen cerradas.

## Anexo documental actualizado

El [anexo conciliado](anexo-lugares-conciliados.md) aplica las decisiones confirmadas a los campos de lugares, conserva originales y separa destinos múltiples. La lista anterior de 77 candidatos queda sustituida documentalmente; no se creó ninguna ficha ni se modificó el lote.

## Independencia de Cipancí y Zona Protectora Abangares

Confirmación expresa del usuario: la Zona Protectora Abangares no pertenece al Refugio Nacional de Vida Silvestre Cipancí ni forma parte de él. Son dos Áreas Silvestres Protegidas separadas geográfica y legalmente, ambas bajo el Área de Conservación Arenal Tempisque (ACAT). Deben permanecer como nodos hermanos; compartir cantón/área de conservación no autoriza fusión o relación padre/hijo.

```text
Área de Conservación Arenal Tempisque
├─ Refugio Nacional de Vida Silvestre Cipancí
└─ Zona Protectora Abangares
   └─ Sitio: Finca Experimental Cerritos [ruta documental del lote]
```

Esta confirmación precisa la independencia de las dos ASP; no añade una confirmación jurídica independiente sobre Finca Experimental Cerritos. El árbol anterior ya las representaba como hermanas; no se requiere cambiar destinos ni referencias por esta aclaración. Sin base, importación o publicación.

## Sector Murciélago distinto del archipiélago

El usuario confirma que **Sector Murciélago** es un lugar distinto del **Archipiélago Islas Murciélago** y señala su omisión. Debe aparecer como identidad documental independiente, sin fusionarlo con el literal «Sector Marino, Archipiélago Islas Murciélago» ni asumir que ese literal lo representa.

La búsqueda local encontró la mención «en sector murciélago es más tranquilo o bien en isla» en `informes.csv`, `INF-CCFD3FDC996762F0`, campo observaciones. Es una comparación con Pocosol: no demuestra por sí sola que ese informe o todas sus personas participaron en Sector Murciélago. El informe también menciona Isla Murciélago; esas identidades no se igualan automáticamente.

La independencia es una decisión cerrada. El padre de catálogo del Sector Murciélago y sus correspondencias concretas requieren evidencia específica; esta aclaración no los establece. Se incluye en la jerarquía de lectura entre sitios sin padre documentado, sin asignar automáticamente una salida, distribución individual o asistencia. Los JSON/CSV de destinos anteriores no se sobrescriben como si ya incluyeran este complemento. Sin base, importación o publicación.

## Criterio vigente: hospedajes mencionados en relatos

Instrucción posterior del usuario: «No incluir los lugares indicados en el relato como hospedaje a menos que estén directamente como el lugar asignado».

Para el anexo de destinos asignados, una mención de hospedaje en acciones, observaciones o relato no crea un candidato ni una correspondencia adicional. Solo se incluye como destino si consta directamente como lugar asignado (`lugar`/`lugar_visitado` o asignación explícita confirmada). Una descripción de alojamiento no se equipara a asignación de actividad.

- KSTR y el nivel Naranjito añadido únicamente por ese alojamiento se retiran de la jerarquía de destinos asignados. El relato original y su mención de visita permanecen intactos; no justifican por sí solos convertirlo en lugar asignado.
- Robles-Kaufman se conserva como **alojamiento confirmado en logística/hospedaje** por la decisión Tortufest. Eso no lo convierte en destino de actividad: el lugar de actividad asignado de esa salida es Pueblo de Tortuguero. Se mantiene como información logística separada, fuera del árbol de destinos asignados mientras no exista asignación directa del lugar en ese rol.
- Si una estación figura directamente como lugar asignado en otra salida, se incluye por esa asignación, no por deducirla del hospedaje.

Este criterio sustituye la inclusión anterior de alojamientos en la jerarquía de destinos. No borra datos originales, decisiones, logística ni fichas existentes y no reabre fechas, inscripciones o asistencia. Los artefactos de destinos `...-02` ya estaban limitados a `lugar`/`lugar_visitado`, sin añadir KSTR o Robles como destinos por hospedaje. No requieren cambio por esta exclusión.

## Sector Murciélago: padre confirmado y registro localizado en reserva

El usuario confirma el padre: Área de Conservación Guanacaste → Parque Nacional Santa Rosa → Sector Murciélago, independiente del archipiélago. Sustituye el pendiente anterior de padre e identificación de asignación.

Se localizó la fila señalada: Solicitudes de salida!A244:Q244, recibida 15/04/2026 18:12:54, periodo 01–03/05/2026. Su inscripción `INS-1DCB8EFFE0E6D2F8` está en **reserva-documental/inscripciones.csv**, con salida_ref vacío, estado original completada y equivalencia técnica confirmada conservada. El inventario `revision/464/Revision de las 464 inscripciones.csv` sí contiene la ruta de Sector Murciélago. La revisión `REV-CONS-A36ADA0AACE10469` documenta la decisión de reserva fuera de importación operativa, sin inventar salida/asistencia.

Corrección del diagnóstico previo: no faltaba asignación de lugar en la fuente original; el registro quedó fuera del anexo porque su alcance era exclusivamente principal. Hay evidencia directa de lugar asignado en la reserva, no solo una observación comparativa. Se incluye Sector Murciélago en la jerarquía documental con este padre y procedencia de reserva; no se promueve la inscripción al conjunto principal, no se crea salida ni se reabre la reserva automáticamente.

El árbol principal ejecutable de 76 nodos sigue siendo una instantánea acotada; este complemento confirmado no le atribuye otra cobertura ni cambia sus CSV. Sin base, importación o publicación.

## Corrección por cobertura de la reserva

La reevaluación encontró asignaciones directas de Robles-Kaufman en 28 inscripciones del inventario de reserva. Por tanto, la exclusión de hospedajes se aplica por registro y rol: no excluye globalmente Robles-Kaufman del catálogo. Tortufest mantiene Pueblo de Tortuguero como actividad y Robles como alojamiento; los otros registros sí documentan la estación como lugar asignado. [Evidencia y límites de cobertura](reevaluacion-csv-migracion.md). No se movieron registros de reserva.

## Parque Municipal Centenario: identidad confirmada

El usuario confirmó que «Parque Municipal Centenario, Guadalupe, Goicoechea» (nodo 18 de la propuesta de 94 nodos) y «San José — Goicoechea — Parque Municipal Centenario, Guadalupe» (nodo 29) corresponden al mismo parque. La propuesta canónica se unifica bajo **San José → Goicoechea → Parque Municipal Centenario, Guadalupe**. Los dos literales y sus referencias documentales se conservan, sin reescribir fuentes. La regla `CENTENARIO_GUADALUPE_UNIFICADO` modifica únicamente la correspondencia; no crea ni fusiona fichas en base, no importa y no decide el estado activo o tipo de catálogo. La numeración era de presentación y no constituye identidad estable.

## Niveles geográficos como fichas padre: confirmado

El usuario confirmó que los niveles geográficos deben ser fichas padre del módulo de lugares. Se cierra `CAT_GEOGRAFIA` y se registra como decisión de representación, no como autorización de escritura. Incluye las seis provincias, diez niveles cantonales y la localidad San Juan de Chicuá documentados en el árbol actual: 17 nodos. Se incluyen Guanacaste/Bagaces, Heredia/Santo Domingo y San José cantón, que no estaban enumerados en la antigua lista parcial de 12. No se añaden nodos ni descendientes supuestos. Los nombres y las referencias originales permanecen. Continúan pendientes el padre organizativo de estaciones ASVO, la sede educativa conjunta y tipos/estado activo de las fichas; esta decisión no autoriza crear registros en base.

## Estaciones de Conservación de ASVO como ficha padre: confirmado

El usuario confirmó que Estaciones de Conservación de ASVO debe ser ficha padre de las estaciones. Se cierra `CAT_ESTACIONES` y se registra `ficha_padre_estaciones`, conservando el literal documental «Estaciones de Conservacion de ASVO» y sus tres hijas: Robles-Kaufman en Tortuguero, Playa Buena Vista y Playa Montezuma. No se cambian nombres originales ni se decide vigencia o clasificación técnica; tampoco se autoriza escritura en base. La jerarquía conserva 93 nodos. Permanecen pendientes únicamente la sede educativa conjunta y los tipos/estado activo de catálogo.

## Instituto y Colegio: sede compartida confirmada

El usuario confirmó que el Instituto de Psicopedagogía Integral y el Colegio Isaac Martin comparten la misma sede. Se cierra `CAT_SEDE_EDUCATIVA`: un solo candidato físico bajo San José → Moravia, con ambos nombres conservados explícitamente y el literal conjunto original intacto. No se divide el lugar, la salida ni sus inscripciones; no se unifican organizaciones como entidades jurídicas. La propuesta mantiene 93 nodos. Solo permanece `CAT_ALTAS` (clasificación y estado activo/inactivo); sin escritura en base, importación ni publicación.

## Clasificación de Parque Natural Urbano Lorne Ross Ashley

El usuario confirmó su clasificación como **Área silvestre protegida** (`protected_area`). Se registra en la propuesta de clasificación, conservando nombre, jerarquía e identidad; no confirma estado activo/inactivo, vigencia ni autoriza altas o importación.

## Diez clasificaciones particulares: confirmadas

El usuario confirmó las clasificaciones propuestas de Estaciones de Conservación de ASVO (Otro), Parque Medardo Guido Acevedo (Sitio comunitario), Parque Ecológico del SINAC Santa Rosa (Sitio comunitario), Parque Municipal Centenario (Sitio comunitario), Oficinas de ASVO (Otro), Oficina administrativa en Pital (Otro), Finca Experimental Cerritos (Otro), Finca Cerro Rayo (Otro), Sector Marino/Archipiélago Islas Murciélago (Sector) y Estación Biológica Isla San José (Estación o proyecto). Se registra en la propuesta de clasificación sin alterar identidades o jerarquías ni aprobar estados activos/inactivos. Los 82 tipos fuera de estas diez confirmaciones y de Lorne Ross Ashley no se consideran aprobados por extensión.

## Clasificaciones de los 93 candidatos: confirmadas

El usuario aprobó expresamente las 82 clasificaciones restantes. Junto con las 11 anteriores quedan confirmados todos los tipos: 10 áreas de conservación, 32 ASP, 13 sectores, cuatro estaciones/proyectos, ocho centros educativos, cuatro sitios comunitarios y 22 Otros. Se conserva el catálogo técnico existente, incluidos los 17 padres geográficos como Otro. Únicamente permanece pendiente el estado activo/inactivo de los 93 candidatos; inactivo preventivo no está aprobado. Sin autorización de altas, importación, base ni publicación.

## Estado inicial activo de los 93 lugares: confirmado

El usuario confirmó los 93 lugares como activos exclusivamente en la propuesta local, incluyendo sus padres. Se sustituye la política inicial de inactivo preventivo; quedan aprobados los tipos y estados propuestos. No se afirma vigencia externa ni se consulta o modifica la base; la decisión no autoriza altas, importación ni publicación.
