# Etapa 5: Trayectoria y métricas diarias básicas

## Alcance local implementado

La ficha real de voluntariado incorpora días-persona, días calendario únicos, horas validadas, participación pendiente y horas pendientes/superpuestas. La tabla desktop/lista compacta móvil incluye desglose por fecha y enlace contextual a Herramientas → Asistencia. No se implementa un módulo general de estadísticas, exportaciones ni filtros nuevos. No se publicaron cambios ni se modificaron datos reales; no requiere otra migración de esquema.

## Fuente y contratos

[volunteerParticipations](../lib/volunteer-participation.ts) conserva su consulta y los campos anteriores y añade `daily` por salida/persona, desde daily_attendance_effective. Es lectura en el mismo statement; no consultas por cada fila. La fila diaria efectiva ya deduplica varios informes y aplica resoluciones vigentes. Los borradores no forman parte de la vista.

[participation-rules](../lib/participation-rules.ts) mantiene intactas participationSummary/participationResult y sus indicadores anteriores. El tipo diario es compartido sin ciclos runtime ni tipos mutuamente dependientes. [dailyParticipationMetrics](../lib/daily-participation-metrics.ts) es una función pura separada que deduplica por salida/fecha, evitando contar dos veces reinscripciones o filas repetidas de una persona. No modifica entradas ni escribe resoluciones.

La autorización de ficha (`volunteers.read`) y la exposición de Trayectoria se mantienen como estaban. No se amplían permisos por unidad ni se exponen detalles de otra salida para explicar una superposición: solo se indica el posible solapamiento. Los enlaces a salidas siguen sujetos a autorización del destino. No se cambia consulta/alcance del archivo histórico.

## Definición de las métricas

| Métrica | Regla |
| --- | --- |
| Salidas confirmadas | Contador anterior, sin cambiar sus reglas de asistencia/conciliación ni sustituirlo por días. |
| Días-persona acreditados | Una persona/salida/fecha positiva en daily_attendance_effective, con participación global de la salida acreditada y sin contradicción global pendiente. Solo categoría explícita voluntariado. |
| Días calendario únicos | Fechas únicas del conjunto anterior para la persona. Dos salidas el mismo día son dos días-persona, pero un solo día calendario. |
| Horas validadas consolidadas | Sumar duración diaria efectiva una vez por salida/fecha, únicamente con participación diaria/global positiva, categoría voluntariado y sin posible superposición con otra salida. Cero explícito es válido; null permanece pendiente/no aplicable y no se imputa como cero de trabajo. |
| Participación pendiente | Días con conflicto/pendiente diario, o positivos cuyo resultado global aún no está acreditado. Una resolución global positiva no resuelve un conflicto diario. |
| Horas pendientes | Registros diarios positivos sin duración válida, con participación global pendiente/no acreditada o con posible superposición. Las negativas no se cuentan como horas faltantes. |
| Sin desglose | Número de salidas registradas sin filas diarias disponibles. No se interpreta como ausencia ni como duración cero. |
| Categoría no documentada | Días sin categoría se muestran excluidos, sin deducir voluntariado de la unidad o del nombre de actividad. Cursos no se suman. |

Una resolución global que rechaza o mantiene pendiente la participación impide consolidar días/horas de esa salida, aunque la evidencia diaria positiva siga visible. No se altera esa evidencia ni se inventa una resolución diaria para uniformar los resultados. El detalle identifica el alcance local y el bloqueo global.

Cuando hay horas desconocidas, salidas sin desglose, registros sin categoría o antecedentes históricos de voluntariado completados, el total se rotula parcial. Se explica que los registros históricos conservan su reconocimiento, pero no se conocen sus horas/días. Los indicadores históricos de voluntariado y de cursos permanecen separados y no se usan como multiplicadores de fechas.

## Posible superposición entre salidas

Si la misma persona tiene participación diaria positiva en otra salida el mismo día, no hay horarios que permitan demostrar trabajo distinto. Se detecta incluso si las horas declaradas coinciden: no se suman ni se toma el máximo/promedio. Los días acreditados se mantienen con las definiciones anteriores; las horas quedan excluidas del acumulado consolidado y se muestra el número de fechas afectadas. Cada salida conserva sus horas locales y su evidencia.

La detección considera otras salidas distintas de Curso, incluidas categorías aún desconocidas por precaución; no presume que esas actividades sean voluntariado. Curso conocido no bloquea el acumulado de voluntariado. No se implementa una aprobación de superposición ni se modifica ninguna fuente para liberar horas: una política/flujo explícito para reconocer jornadas distintas puede diseñarse más adelante. Hasta entonces, el total es parcial. No se bloquearon informes del 70 por esta coincidencia entre salidas.

## Pruebas ejecutadas

Entorno scripts/local-env.zsh: Node 26.13.1, npm 11.7.0 y PostgreSQL 18.7 desechable.

- **228 unitarias correctas**, incluyendo cuatro casos nuevos de métricas: duplicación de registros, cero/null, dos salidas mismo día, días calendario/días-persona, conflictos globales/diarios, cursos, categoría desconocida e historia sin desglose. Se conserva la prueba de igualdad exacta del resumen anterior. No es una cifra de cobertura global.
- **daily-conciliation:** consultas reales y agregación después de finalizar/conciliar; una salida aporta 4 h, otra el mismo día deja ambas fuera del consolidado; al clasificar la segunda como Curso se conserva solo la de voluntariado, y categoría desconocida vuelve a señalar riesgo sin inventar clasificación. Sin correo.
- **volunteer-participation:** asistencia previa, deduplicación, resoluciones/versiones y evidencia nueva sin regresión.
- **historical-completion:** 20 controles de fuentes y participaciones históricas intactas, sin nuevos informes, asistencia o mensajes.
- TypeScript y lint correctos. Build Next aislado y comprobaciones HTTP/Auth.js/cron/server-only correctas, sin proveedores ni base de aplicación. Las bases y copias temporales se retiraron.

## Verificación de navegador y persistencia

CUA con ficha real de Kai ficticio en fixture aislado: dos informes de tres días, dos fechas discrepantes y una concordante. Trayectoria muestra una salida acreditada, tres días-persona, tres días calendario únicos, cuatro horas como total parcial y dos registros de horas pendientes. Los tres registros restantes sin desglose se señalan explícitamente. El desglose abre fechas y evidencia.

A 390×844 el documento mide 390 px sin desbordamiento horizontal. Se navegó desde el enlace de evidencia a Asistencia de la salida y se regresó mediante el contexto existente a la sección Participaciones, conservando indicadores. Se repuso el viewport. Las esperas de compilación de Next al navegar no se trataron como fallos de negocio ni se cambiaron enlaces para evitarlas.

SQL de solo lectura cotejó 3 días, 4 horas y 2 pendientes del fixture; cero resoluciones o mensajes creados en este recorrido. La siembra ficticia fue SQL, no una afirmación de haber generado los informes mediante CUA. Evidencia agregada: [metrics-verification.json](../tests/participation-visual/metrics-verification.json). El modo `seed-daily.mjs --metrics` permite reproducir el caso y `verify-metrics.mjs` comprueba el destino/cotejo y detiene el fixture; active.json, clúster y copia temporal retirados.

## Límites pendientes

No hay nuevas métricas oficiales para cursos/colaboración, rankings, equivalencias económicas o certificados. No hay política implementada para aprobar superposiciones entre salidas ni interfaz de estadísticas completa. La etapa 6 conserva auditoría integral y matriz visual ampliada; lectores hablados, dispositivos físicos, otros motores, forced-colors/zoom e infraestructura siguen separados. No se atribuye a esta prueba una validación de esos controles.

Seguimiento posterior: la [auditoría final local de etapa 6](auditoria-final-participacion-diaria.md) registra las correcciones y verificaciones nuevas del conjunto; las evidencias anteriores conservan su fecha y alcance, sin publicación.
