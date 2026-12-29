# Anotaciones históricas y pendientes actuales

## Alcance del cotejo

Cotejo documental local posterior al curso de Pico Blanco y al retiro de cuatro registros de Xinia. Se leyeron los CSV principales y de reserva, las decisiones conciliadas y los informes de ejecución/correcciones posteriores. No se consultó nuevamente producción, no se ejecutaron pruebas funcionales ni se modificaron datos, fuentes, marcas de revisión o estados. La evidencia de producción citada corresponde a las verificaciones anteriores, no a una nueva consulta.

**Conclusión:** no se identificaron nuevas decisiones obligatorias del usuario entre las 1024 anotaciones originales etiquetadas `pendiente`. Su tratamiento histórico está atendido; esto no significa que se hayan descubierto los datos faltantes o resuelto individualmente todos los estados de informe. La etiqueta del CSV se conserva y no debe interpretarse como una cola actual de tareas.

## Desglose y decisiones aplicables

Se excluyeron del conteo los cuatro documentos retirados de Xinia y sus doce anotaciones. Quedan 862 anotaciones principales y 162 de reserva; son filas por campo, no 1024 inscripciones distintas.

| Anotaciones | Contenido original | Tratamiento vigente y evidencia |
| ---: | --- | --- |
| 349 | Cantidad de asientos no documentada (187 principales y 162 de reserva) | Conservar desconocida; ofrecer transporte no permite deducir un asiento. Requisito explícito de conservación sin supuestos y [representación histórica](representacion-historica-asvo.md), verificada en la [aplicación archivística](aplicacion-archivistica-local.md). No requiere pedir una cifra para cerrar la migración. |
| 277 | Precisión horaria de inicio/fin de informes (139 + 138) | Conservar el timestamp original en la evidencia de revisión; una fecha de calendario no sustituye la hora ni autoriza corregirla. [Contrato ampliado](revision-historica-ampliada.md) y cotejo de raw/revisiones en la [ejecución productiva](ejecucion-produccion-historia.md). No son 277 fechas por confirmar. |
| 139 | Estado de informes desconocido | Decisión `Confirmacion estados desconocidos de los 140 informes.json`; el informe 470 se retiró posteriormente por decisión explícita, dejando 139. Conservar contenido y procedencia sin asignar borrador/finalizado ni acreditar asistencia. La decisión no resuelve individualmente el estado: ese desconocido sigue siendo válido y no exige reconfirmación. |
| 131 | Solicitud organizativa original no localizada para agrupaciones documentales | `Confirmacion agrupaciones historicas 134 convocatorias.json` aprueba agrupaciones con organización vacía. Se preservan agrupaciones y vínculos conciliados; no fabricar solicitantes ni solicitudes por persona. El número de anotaciones no equivale al total de convocatorias. [Ejecución verificada](ejecucion-produccion-historia.md). |
| 50 | Estado de inscripciones sin respaldo: 40 anotaciones de ausencia y 10 controles de responsables | `Autorizacion inscripciones historicas derivadas de informes.json` permite documentos históricos sin formulario original ni estado inventado. Las diez anotaciones de responsables no significan diez inscripciones adicionales: los conteos pueden superponerse. Se conservan los 70 documentados y sus vínculos, [verificados al aplicar](ejecucion-produccion-historia.md). |
| 41 | Recepción original desconocida (40 + 1) | No sustituir por fecha de preparación ni fabricar orden FIFO. Autorización de inscripciones derivadas y [persistencia archivística](aplicacion-archivistica-local.md). Conservar vacío no es un bloqueo. |
| 37 | Periodos individuales confirmados distintos del bloque | Mantener ambas fechas, sin recortar ni inventar flexibilidad. Decisiones de periodos de los informes y [modelo archivístico](aplicacion-archivistica-local.md); incluye `Confirmacion periodos historicos informes 335 y 338.json`, que cierra el pendiente de esos dos informes citado en una decisión anterior. |
| **1024** | **Anotaciones originales todavía etiquetadas pendiente** | **Tratamientos atendidos; no se cambia la etiqueta ni se declaran conocidos los valores.** |

Los archivos de decisión nombrados están en `outputs/migracion-final-asvo-2026/consolidado/antecedentes/decisiones/`, fuera de este repositorio. Se citan para trazabilidad, sin copiarlos ni reescribirlos. Los informes de fases anteriores conservan sus pendientes de aquella fecha: prevalecen sus actualizaciones y los cierres posteriores, no una recomendación antigua aislada.

## Correcciones posteriores atendidas

- Las once confirmadas tienen siete salidas operativas: [regularización y verificación](regularizacion-once-confirmadas.md). No queda por pedir otra agrupación.
- Las 56 canceladas conservan sus estados: siete vínculos exactos previos y 48 vínculos en 29 salidas no concretadas; el caso restante es el curso cancelado de Álvaro. [Vínculos](vinculos-cancelaciones-historicas.md), [salidas no concretadas](salidas-no-concretadas.md) y [Pico Blanco](ajuste-curso-pico-blanco.md).
- Las 327 completadas se muestran como 311 participaciones de voluntariado y 16 participaciones en el curso de Pico Blanco; sus 17 solicitudes incluyen la cancelación de Álvaro. No se crea una salida de voluntariado para el curso ni asistencia inventada. [Cierre](curso-cartografia-y-retiros.md).
- Los cuatro documentos de Xinia se retiraron de vistas/conteos con sus doce anotaciones: cuatro de salida, cuatro de estado y cuatro de recepción. Originales y auditoría conservados. Sus otras inscripciones permanecen. [Cierre y verificación](curso-cartografia-y-retiros.md).
- Jerarquía, tipos y estado inicial de los 93 lugares aprobados quedaron resueltos y aplicados; Pico Blanco añadió después dos fichas, total 95. Los lugares originales no documentados siguen desconocidos, salvo correcciones expresamente autorizadas. No hay que volver a confirmar el catálogo completo.

## Pendientes reales, separados de la conciliación

Gestión habitual según el último balance y las instrucciones del usuario:

- **Cahuita:** designar al 70 y presentar el informe; la posibilidad técnica ya está implementada, sin reabrir la salida.
- **Junquillal y Tenorio:** presentar los informes pendientes con los responsables ya asignados; conservar los estados actuales por instrucción del usuario. Este documento no ejecuta ni vuelve a verificar esas acciones.

No se confunden esos informes nuevos pendientes con los 139 documentos de informe histórico cuyo estado se conservó desconocido. Las otras salidas confirmadas continúan su seguimiento normal; no constituyen nuevas decisiones de conciliación.

Siguen independientes los controles de interfaz histórica pendientes, matriz móvil/roles/accesibilidad, lectores hablados, dispositivos físicos, otros motores, CI remota, infraestructura y retención institucional. No se completan por este cotejo ni bloquean retroactivamente la conservación archivística ya autorizada.

## Conservación y verificación de esta actualización

Solo documentación local y TODO/README: sin SQL, migraciones, importación, publicaciones o cambios funcionales. Se verificaron conteos por campo, enlaces relativos de la documentación modificada y ausencia de cambios de contenido mediante SHA256 de todos los archivos del consolidado antes/después de la edición. No se ejecutaron suites de aplicación porque no cambió código funcional. Este cotejo no modifica las 3018 revisiones visibles ni marca en la base las anotaciones como resueltas.
