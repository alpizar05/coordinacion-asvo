# Rediseño local del informe del 70

## Organización

1. Datos de la gira: lugar, fechas reales, persona funcionaria, equipo confirmado (incluido el 70), labores y tipo de gira.
2. Días de la gira: anterior/siguiente y selector de fecha; acciones del grupo y participación/horas de cada participante autorizado en esa fecha.
3. Observaciones y recomendaciones opcionales.
4. Vista previa completa y confirmación antes de finalizar. Guardar borrador permanece disponible en todas las secciones; Finalizar se presenta en Revisión.

El usuario confirmó **omitir agregar participantes desde el enlace del 70**. Las personas faltantes se gestionan desde Coordinación. No se ampliaron permisos ni se generan inscripciones implícitas.

## Persistencia y compatibilidad

Migración local nueva **0024**: narrativas por informe/fecha, clave única, límites de texto, periodo autorizado y protección de informes finalizados. El guardado integra informe, declaraciones, narrativas y auditoría en la transacción existente. Finalizar requiere acciones del grupo para cada fecha; el borrador admite textos incompletos. Las políticas confirmadas de horas y conciliación permanecen.

Los informes anteriores conservan su relato general; no se distribuye ni inventa texto diario. `general_v1` mantiene consumidores anteriores; al guardar desde el formulario nuevo se usa `by_day_v1`. Un consumidor antiguo no puede sobrescribir un informe que ya usa acciones por día. Los informes de asistencia global conservan su formulario anterior.

Cambiar fechas no elimina texto ni declaraciones preparados fuera del nuevo periodo: se conservan y se informa el conflicto. Deben revisarse/restaurarse las fechas antes de guardar. Los días no se interpretan automáticamente como asistencia, ausencia ni horas. Ningún dato histórico se rellena.

## Evidencia ejecutada

- Node 26.13.1; PostgreSQL desechable 18.7.
- TypeScript y lint; 236 pruebas unitarias, contratos compartidos y compilación de producción aislada con pruebas de seguridad HTTP/Auth.js/cron (sin proveedores).
- Integración `daily-report`, `daily-conciliation`, `functional-actions`, `schema-migrations`: conservación de esquema previo, duplicados, rollback, consumidores anteriores, estados, concurrencia y ausencia de correos.
- CUA consumidor real, desktop 1366×900 y celular 390×844: equipo incluido el 70, paginación con foco al encabezado de fecha, errores de días ocultos, corrección independiente, vista previa, controles deshabilitados durante el guardado, borrador y precarga, finalización bloqueada. Ancho móvil calculado: 390/390, sin desbordamiento horizontal.
- SQL posterior al recorrido: informe finalizado, tres narrativas y seis declaraciones, cero mensajes en ambas colas. Evidencia reproducible: `tests/participation-visual/report-redesign-verification.json`. Fixture retirado.

La evidencia CUA anterior precede solo al ajuste de presentación de fechas en la vista previa y la agrupación de participación en la lectura final; estos ajustes y la exposición accesible de registros conservados fuera del periodo tienen comprobación de tipos; la lectura final agrupada también entró en la compilación aislada. Sin segunda inspección visual de esos ajustes. No se declara cobertura integral de lectores hablados, dispositivos físicos, todos los navegadores o todos los informes históricos. No se probaron visualmente todas las variantes de fallos de transporte; se mantiene cobertura de contratos e integración.

No se publicó, se conectó a beta, se aplicó esquema real ni se enviaron comunicaciones. El despliegue futuro debe incluir las migraciones locales pendientes en orden, incluida 0024; no ejecutar solo la nueva UI sobre el esquema anterior.

## Ajuste posterior: filas compactas de participación

Decisión posterior del usuario: quitar la observación individual del día, utilizar una casilla de participación (sí/no) y proponer 8 horas enteras. Cada fila contiene ahora nombre/casilla y Horas. Al marcar se asignan 8 horas si no había una cantidad; pueden editarse entre 0 y 24. Al desmarcar se preparan horas nulas, aunque el control deshabilitado muestra la sugerencia 8. No se almacenan esas horas sugeridas para personas sin participación. Las horas ya guardadas se precargan; una duración desconocida de un borrador anterior sigue vacía hasta que se edite o se marque nuevamente.

Las casillas inicialmente desmarcadas del formulario nuevo se preparan como `no_participo`. También se presenta así un `sin_registrar` del borrador que se abre en esta interfaz binaria. Es una propuesta de edición local: la revisión y confirmación final explican que las casillas sin marcar son «No participó»; guardar un borrador nunca genera evidencia acreditada. No se alteran informes existentes al consultarlos ni se rellenan declaraciones históricas.

Se retira la obligación de explicar jornadas de más de 12 horas, según la eliminación de ese campo solicitada. La migración **0025** quita únicamente esa restricción; mantiene entero 0–24, horas nulas para no participantes, identidad, periodo, permisos y bloqueo de informes finalizados. La columna y observaciones anteriores se conservan como evidencia y siguen apareciendo en la revisión/lectura si existían. Las observaciones generales opcionales de la gira permanecen.

Evidencia nueva: TypeScript, lint, 236 unitarias y contratos; integración local `daily-report`, `daily-conciliation`, `schema-migrations` aprobada, incluida aceptación de 13 h sin observación, restricciones restantes, compatibilidad y segunda ejecución de migraciones. CUA real 390×844 y 1366×900: checkbox, 8 h al marcar, edición a 13 h, bloqueo pending, guardado y precarga de borrador. Móvil: ancho 390/390, cero campos de observación individual. SQL: un borrador con seis declaraciones (una participación de 13 h sin observación, cinco no participaciones con horas nulas), cero evidencia diaria acreditada y cero correos. Fixture retirado. Evidencia: `tests/participation-visual/report-compact-verification.json`.

No se repitió compilación de producción ni la finalización completa en CUA para este ajuste acotado; la finalización y conciliación siguen cubiertas por integración local. Lectores hablados y dispositivos físicos permanecen pendientes.

## Homologación visual del informe y alternativas de días

Los botones de avance sin variante explícita heredaban `app/style.css` (`button:not([name])`: amarillo, hover negro). El informe privado no está dentro del alcance `.coordination-content`; por eso esa jerarquía no se aplicaba aquí. Se corrigió en `daily-report.css`, con alcance exclusivo `.outing-report-page .outing-report-form`: verde para avanzar/finalizar, blanco para guardar borrador y navegación, cierre sutil y descarte rojo. Se conservaron los estados de foco, errores y disabled; el selector móvil de secciones recibe el contenedor de diálogo apropiado sin cargar reglas globales del portal de Coordinación en páginas públicas.

Evidencia nueva CUA con consumidor real y servicios ficticios: desktop 1366×900 y celular 390×844. Colores computados: principales `rgb(82,106,61)` con texto `rgb(254,254,254)`; hover principal observado `rgb(64,85,46)`; secundarias `rgb(254,254,254)`. Comprobados avance, navegación de secciones, selector móvil, cierre sutil, cancelar blanco y finalizar verde. Foco de teclado visible (outline solid), ancho móvil 390/390. No se guardaron datos ni se enviaron formularios en este recorrido. Tipos y lint ejecutados. Fixture retirado.

Se prepararon tres alternativas visuales fuera del código funcional: **Pestañas de fechas**, **Índice de jornadas** y **Días desplegables**. Son propuestas; no se sustituyó todavía el mecanismo anterior/siguiente. La elección seguía pendiente al cierre de esa revisión; se resolvió posteriormente con el índice abreviado descrito abajo. No se ejecutó una nueva compilación o integración SQL para este cambio de presentación, ni pruebas con lector hablado o dispositivo físico.

## Índice abreviado aplicado

Se reemplazó anterior/siguiente y el desplegable permanente por el índice aprobado: primera jornada, actual, vecinas y última, con puntos suspensivos que abren un selector de todas las fechas. La primera versión incluía «Elegir fecha»; se retiró en el ajuste posterior. El selector ahora se abre desde «…» cuando hay jornadas omitidas. La fecha completa permanece en el encabezado del día.

La función pura `lib/report-day-navigation.ts` limita a siete botones el índice amplio y a cinco el compacto. En contenedores de menos de 240 px se conserva un único «…» y se omiten los vecinos intermedios para mantener primera/actual/última y el selector. Esta adaptación permite mantener áreas de 44 px. El selector reutiliza `CoordinationModal`: Escape/cancelar devuelve foco al disparador, elegir una fecha lleva el foco al encabezado diario. Todos los controles se bloquean durante pending.

El estado de acciones, declaraciones, personas y horas sigue en el formulario padre; cambiar de fecha solo actualiza la fecha activa. No se desmontan los paneles diarios ni se guardan datos automáticamente. Los errores por campo continúan revelando la fecha correspondiente y enfocando el campo, con prioridad sobre el foco de navegación.

### Verificación nueva

- Entorno local fijado Node 26.13.1; PostgreSQL desechable 18.7.
- TypeScript, lint, 239 unitarias aprobadas, incluidas nuevas pruebas de extremos, índices inválidos, giras de 15/31/10000 días y límite de controles.
- Fixture reproducible: `source scripts/local-env.zsh` y `node tests/participation-visual/fixture.mjs --long-report`. El flag amplía solo los periodos ficticios pasados a 15 días; el fixture normal conserva su comportamiento.
- CUA con consumidor real: 1366×900, 390×844 y 320×740. Índice amplio `1 … 6 7 8 … 15`; compacto `1 … 7 … 15`; mínimo estrecho `1 7 15` con selector completo. Sin desbordamiento horizontal en los dos anchos móviles.
- Editar días 1 y 7, alternar entre ellos y conservar textos, casillas y horas diferentes; saltar al día 15; abrir las 15 opciones; Escape/retorno al disparador; foco al encabezado tras selección.
- Preparar 25 h en día 7, regresar a día 1 e intentar guardar: se revela día 7 y se enfoca el error de horas. Corregir y reintentar sin pérdida; índice/selector bloqueados durante la respuesta demorada.
- Guardado confirmado en base desechable: borrador, 15 narrativas y 30 declaraciones; conservados texto/6 h del primer día y texto/9 h del séptimo, cero evidencia acreditada y cero correos. Fixture retirado. Evidencia: `tests/participation-visual/report-index-verification.json`.

No cambió ningún contrato de servidor, migración, regla de autorización, cupo, conciliación o notificación. No se repitieron integración de negocio, compilación ni finalización completa en CUA para esta modificación de navegación; siguen disponibles las pruebas de las etapas anteriores. Lectores hablados, dispositivos físicos y otros motores permanecen fuera de esta verificación. Sin publicación ni datos reales.

### Ajuste posterior: selector solo en «…» y filas móviles

Se retiró «Elegir fecha». El selector completo permanece en los botones «…» del índice, con Escape y retorno de foco; en giras cortas sin jornadas omitidas todas las fechas están directamente visibles. A menos de 240 px de contenedor se conserva un único botón «…», suprimiendo vecinos accesorios y el segundo botón repetido; el índice compacto puede replegarse si todas las fechas están directamente visibles.

En celular (hasta 640 px), la casilla y el nombre ocupan todo el ancho de la fila, con saltos naturales entre palabras y sin truncamiento. Horas aparece debajo en una línea compacta con campo de 5 rem. Los errores de horas ocupan el ancho disponible. Desktop mantiene sus dos columnas.

Evidencia nueva: CUA en 390×844, 320×740 y 1366×900 con nombres ficticios completos («María Fernanda Rodríguez Alvarado» y «Juan Carlos Gabriel Hernández Rodríguez»). Nombre y fila de 264 px a 390 px, horas debajo; sin desbordamiento en los dos anchos móviles. Cero botones «Elegir fecha», quince opciones accesibles desde «…» a 320 px, Escape retorna a «…», y las 7 h preparadas del primer día se conservan tras navegar al séptimo y regresar. Desktop conserva columnas 542/112 px. No se envió formulario ni se verificó un nuevo commit SQL en este recorrido. Tipos, lint y 239 unitarias aprobadas. Sin repetir build ni integración SQL para estos cambios de presentación. Fixture retirado; evidencia en `tests/participation-visual/report-mobile-layout-verification.json`. Lectores hablados y dispositivos físicos siguen pendientes.

Reproducción ficticia: `source scripts/local-env.zsh` y `node tests/participation-visual/fixture.mjs --long-report --long-names`. Los nombres largos se aplican únicamente al fixture cuando se indica ese flag. Sin beta, publicación o proveedores reales.

## Precarga según fechas individuales y mínimo de una hora

Decisión vigente posterior del usuario:

- Fila nueva dentro de las fechas individuales registradas/autorizadas y del periodo del informe: participación marcada y 8 horas propuestas, incluido el 70. En fechas flexibles se usa exclusivamente la intersección con cada inscripción; no se extiende a toda la gira ni se fabrican fechas desconocidas.
- Desmarcar prepara `no_participo`, horas nulas y control deshabilitado/vacío. Volver a marcar habilita el control y propone 8 h.
- Participó admite horas enteras **1–24**; cero, negativos, decimales y entradas malformadas se rechazan. Un borrador incompleto todavía permite duración desconocida; finalizar mantiene el requisito de horas y la revisión explícita.
- Las decisiones/horas ya guardadas prevalecen sobre la precarga. No se vuelve a marcar una ausencia guardada ni se reemplazan horas editadas al navegar. Las declaraciones preparadas fuera de un periodo cambiado se conservan para revisión.

`lib/report-daily-rows.ts` calcula solo el estado editable. Guardar borrador no acredita asistencia ni horas. La migración **0026** agrega `daily_report_minimum_hour` como CHECK NOT VALID: exige el mínimo en nuevas escrituras, sin recorrer, eliminar ni normalizar la evidencia anterior de 0 h. Esa evidencia sigue consultable; editar un borrador que conserve 0 h requiere corregirlo. La restricción queda deliberadamente sin validar sobre todo el historial; no debe ejecutarse VALIDATE como si todos los registros históricos cumplieran el mínimo nuevo. No se cambian las resoluciones históricas de Coordinación ni los lectores de métricas para ocultar esos ceros.

Esta definición sustituye las partes anteriores que permitían 0 h o dejaban todas las filas nuevas desmarcadas. No aplica un backfill ni acredita asistencia a partir de una solicitud.

### Evidencia nueva

Tipos, lint y 242 unitarias aprobadas. Nuevas pruebas de fechas individuales, 8 h, ausencia guardada, horas editadas, desconocidos, rangos disjuntos y conservación del estado. Integración local `daily-report`, `daily-conciliation`, `schema-migrations`: mínimo, validaciones, rollback, concurrencia, evidencia previa de 0 h intacta al aplicar 0026 y rechazo de nuevas escrituras con 0; migraciones repetibles sin duplicados. El escenario de actualización usa comprobación explícita de los triggers diferidos antes del DDL dentro de la transacción ficticia; no se deshabilitan los triggers.

CUA real 390×844 y 1366×900: gira de 15 días, 70 solicitado por todo el periodo y otra persona únicamente en días 3–5; precarga marcada/8, desmarcado con horas deshabilitadas/vacías, 0 rechazado, al volver a marcar se proponen 8 y guardado correcto con 1 h. Borrador guardado/precargado conserva ausencia del primer día. SQL desechable: 18 declaraciones (15 del 70 y 3 de la persona con fechas flexibles), primer día no_participo/null, día 3 de esa persona 1 h, días 4–5 con 8 h; cero evidencia acreditada y cero correos. Fixture retirado. Evidencia: `tests/participation-visual/report-defaults-verification.json`.

Reproducir con `node tests/participation-visual/fixture.mjs --long-report --individual-dates`, luego de activar `scripts/local-env.zsh`. Sin nueva finalización completa en CUA, lector hablado, dispositivo físico o compilación de producción en este ajuste. No se publicaron cambios ni se aplicó 0026 a datos reales.
