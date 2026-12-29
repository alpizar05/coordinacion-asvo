# Participación diaria y horas enteras: diseño y compatibilidad

## Decisiones confirmadas posteriormente

Esta actualización prevalece sobre las alternativas D1–D5 de la sección 9, conservadas como antecedente del diseño:

- **D1:** no validar ni clasificar actividades para admitir las horas. No agregar exclusiones automáticas de traslado, reuniones u otros tipos de actividad; se conservan los campos existentes de labores del informe, sin nuevas reglas de elegibilidad por actividad.
- **D2 (actualizada por decisiones posteriores):** horas enteras de 1 a 24 para nuevas duraciones informadas; sin observación individual obligatoria sobre 12 h. Se conservan las observaciones y los ceros históricos. Propuesta inicial: 8 h únicamente en fechas individuales autorizadas.
- **D3 (actualizada por decisión posterior):** las declaraciones nuevas/editadas con Participó requieren mínimo 1 hora cuando se informa duración; finalizar exige horas. No participó y Sin registrar mantienen horas null/no aplicables. Los ceros históricos se conservan sin reescribirlos. Véase el ajuste de precarga al final.
- **D4:** para finalizar se exige participación explícita de cada persona/día cubierto y horas enteras para Participó. Fuera de cobertura no se imputa ausencia. Borradores admiten incompletos; la regla de al menos una participación positiva sigue vigente.
- **D5:** horas concordantes de informes finalizados se validarán automáticamente, sin duplicarlas entre 70; Coordinación resuelve discrepancias y excepciones. No hay aprobación universal obligatoria añadida.

D1–D5 ya no requieren confirmación. La habilitación de finalización y las métricas dependen ahora de implementar lectores y conciliación diarios, no de repetir estas decisiones. Los criterios propuestos de cobertura mixta y superposición conservan su seguimiento técnico para las etapas correspondientes.

## 1. Alcance y estado

Etapa 1: análisis del código actual y diseño documental local. **No implementado ni aprobado íntegramente:** las reglas confirmadas se separan de recomendaciones y decisiones abiertas. Sin cambios funcionales, SQL, migraciones, fixtures, proveedores, datos reales o publicación. La lectura de pruebas aporta evidencia de su intención; no se ejecutaron ni se acredita una nueva verificación funcional/CUA.

Objetivo: declarar y acreditar participación por persona y fecha junto con horas enteras de trabajo, extendiendo la conciliación existente sin inventar datos diarios para informes anteriores. Este documento es la entrada para la etapa de modelo, no una autorización de migración ni de aplicación real.

## 2. Implementación localizada y comportamiento que debe conservarse

| Área | Código revisado | Comportamiento actual |
| --- | --- | --- |
| Informe y participantes | [outing-report.ts](../lib/outing-report.ts) | Una fila por salida y registro del 70; `participants` contiene id de inscripción, nombre y `attended` booleano. La identidad de persona se recupera mediante registrations, no por nombre. Roster de inscripciones confirmadas. No hay desglose diario ni horas. |
| Validación | [outing-report-validation.ts](../lib/outing-report-validation.ts) | Forma runtime, fechas reales y orden, campos obligatorios finales, al menos una persona seleccionada y confirmación de exactitud. Borrador admite campos finales incompletos. No valida actualmente un calendario diario ni la intersección de fechas individuales con salida/informe. |
| Formulario real | [report-form.tsx](../app/resumen-salida/[token]/informe/report-form.tsx) | Selección por persona para toda la salida; al finalizar, las no seleccionadas se guardan como no participantes. Secciones montadas, errores compartidos, revelado/foco, busy/pending y conservación ante fallos. |
| Acceso y acciones | [reports.ts](../app/actions/reports.ts), [authorization-sql.ts](../lib/authorization-sql.ts), [staff-report-cases.ts](../lib/staff-report-cases.ts) | Enlace vigente, no revocado, inscrito confirmado y asignado como 70, recurso correcto y salida abierta/confirmada/completada. Límite de abuso. Coordinación concilia con permiso `attendance.reconcile` sobre la unidad vigente. El enlace no concede permisos de Coordinación. |
| Guardado | [outing-report.ts](../lib/outing-report.ts), [workflow-transitions.ts](../lib/workflow-transitions.ts) | Bloqueo de salida, enlace/informe y versión del borrador; al finalizar se comprueba roster. Informe y auditoría dentro de la misma transacción. Finalizado bloqueado; finalizar no completa automáticamente la salida. Sin Graph/correo generado por este guardado. |
| Resultado | [report-result.ts](../lib/report-result.ts) | FormResult específico con éxito explícito e id/status coherentes; proyección a destino solo tras guardado confirmado. No interpretar respuesta desconocida como éxito. |
| Evidencia | [0001_initial.sql](../migrations/0001_initial.sql) | `volunteer_attendance_evidence` lee solo informes finalizados, agrupa por informe/persona y genera snapshot de evidencia. Un borrador nunca acredita. No calcula días ni horas. |
| Conciliación | [attendance-reconciliation.ts](../lib/attendance-reconciliation.ts), [interfaz](../app/coordinacion/attendance-reconciliation.tsx) | Casos por salida/persona: contradicción o resolución previa. Participó/No participó/Mantener pendiente; motivo obligatorio, snapshot, versión y auditoría. No modifica informes. |
| Vigencia de resolución | `attendance_resolution_is_current` en 0001 | Una evidencia revisada retirada/modificada invalida; nueva evidencia concordante puede conservar resolución positiva/negativa; nueva contraria la invalida. Para decisión pendiente, evidencia nueva exige revisión. |
| Trayectoria | [volunteer-participation.ts](../lib/volunteer-participation.ts), [participation-rules.ts](../lib/participation-rules.ts) | Evidencia positiva sin negativa acredita automáticamente; contradicción excluye hasta conciliar. Una salida se cuenta una vez pese a reinscripciones/informes. Curso excluido del total de salidas de voluntariado. |
| Historia conciliada | [cierre documental](estado-anotaciones-historicas.md), [Pico Blanco](curso-cartografia-y-retiros.md) | Archivo y participaciones históricas tienen indicadores propios. Las 311 participaciones de voluntariado y 16 de curso no aportan días u horas no documentados. No modificar originales, estados desconocidos o informes históricos. |

**Consecuencia clave:** no se puede reutilizar el significado de un checkbox sin marcar para el nuevo estado diario Sin registrar. Tampoco agregar aprobación manual obligatoria por analogía: hoy la evidencia concordante ya acredita asistencia.

## 3. Definición confirmada

- Declaración por **persona y fecha**, no horas globales del grupo.
- Estados visibles: **Participó**, **No participó**, **Sin registrar**.
- Horas completas expresadas como **enteros**, sin minutos ni entrada/salida. No redondear decimales silenciosamente.
- Participó permite horas; No participó no admite horas de trabajo; Sin registrar no equivale a ausencia o cero.
- Campo de horas vacío = duración desconocida; cero = cero declarado. Su aceptación al finalizar con Participó requiere la decisión D3.
- Borrador editable e incompleto, sin acreditar participación ni aportar horas oficiales. Finalizado bloqueado.
- Conservar periodos individuales, varios 70, conciliación de asistencia y declaraciones originales; evitar doble conteo.
- Coordinación puede revisar y conciliar. Se distingue ese permiso de la decisión aún abierta sobre aprobación universal de todas las horas.

## 4. Modelo mínimo propuesto (sin DDL implementado)

### 4.1 Informe y declaraciones

Agregar un discriminador persistido de formato: **resumen anterior / diario**. Su adopción se decide en servidor: omitir un campo del request no puede permitir a un formulario nuevo eludir las reglas diarias. Los finalizados anteriores conservan el modo anterior sin regenerar participantes; los borradores anteriores conservan su modo al reanudarse. Conversión de un borrador anterior solo con revisión explícita, no backfill automático.

Para modo diario, tabla hija específica del informe con:

| Dato | Representación propuesta |
| --- | --- |
| Identidad de fuente | Informe + inscripción confirmada perteneciente a su salida; UUID de persona verificado por relación, no por nombre |
| Fecha de trabajo | PostgreSQL date / texto de contrato AAAA-MM-DD, sin conversión UTC de medianoche |
| Participación | participo / no_participo / sin_registrar |
| Horas | Entero nullable, no negativo; límite D2 por acordar |
| Procedencia | Informe y responsable ya existentes; no repetir nombres/contactos como nuevas claves |

Una declaración por informe/persona/fecha; mantener inscripción de origen para trazabilidad y detectar reinscripciones de la misma persona antes de decidir, sin fusionarlas por nombre. Constraints coherentes con FK, unicidad y dominio; detalle técnico en etapa 2. No escribir datos diarios simultáneamente en JSON y tabla como dos fuentes mantenidas independientemente.

Contrato conceptual de entrada: versión de formato, versión del informe/roster y lista acotada de `{registrationId, date, participation, hours}`. El servidor resuelve persona, salida y permisos; no acepta UUID de persona arbitrario junto con otro registro. Validar estructura, tamaño, referencias, fecha, estados, número entero y duplicados antes de persistir; devolver juntos errores independientes mediante FormResult existente. Usar claves estables por inscripción/fecha/campo y DOM por instancia; no índices visuales que cambien al ordenar.

Fallo general para acceso, enlace, roster/periodo actualizado, versión o persistencia; errores de campo para valor, fecha editable o combinación inválida. No ampliar FormResult con otro sistema genérico.

### 4.2 Resoluciones

Extender el mecanismo de conciliación con resoluciones append-only por salida/persona/fecha, separando **decisión de participación** y **decisión de horas**. Pueden persistirse juntas cuando se resuelvan conjuntamente, pero su vigencia y evidencia deben poder evaluarse por dimensión. Referenciar evidencia y autor, motivo, fecha y versión; no modificar informes finalizados. Sin resoluciones artificiales para cada coincidencia si se elige acreditación automática.

Mantener las resoluciones globales existentes con su alcance salida/persona. **No convertirlas en resoluciones diarias ni horas aprobadas.** No extender simplemente su CHECK o añadir una fecha nullable sin definir claves, lectura y compatibilidad. Preferir una extensión específica reutilizando políticas, transacciones y decisiones, no otro sistema de autorización/conciliación.

La versión diaria de participación incluye datos relevantes de participación y pertenencia; la de horas incluye participación y horas. Cambios solo de horas no invalidan por sí mismos una decisión de participación. No usar el updated_at global del informe como única versión de todos los días: modificar un día no debe invalidar días ajenos. Guardado sigue protegido por la versión global del borrador y por bloqueos transaccionales.

## 5. Calendario, personas y cobertura

Propuesta: el calendario que el 70 puede declarar se obtiene de fechas reales del informe intersectadas con el periodo individual autorizado. La salida aporta contexto y límites aprobados, pero una fecha individual históricamente aprobada fuera del bloque no se recorta ni se corrige automáticamente. Para esa excepción se reutiliza la evidencia/autorización vigente; si las fechas actuales son insuficientes o incompatibles, mostrar un conflicto general y pedir revisión de Coordinación. No ampliar fechas de inscripción desde el informe.

Las fechas reales del informe aún son editables: ampliar el periodo no debe autorizar personas/días nuevos por sí solo. Revalidar todo contra la base al guardar. El alcance observado por cada 70 puede ser menor al de la salida: no exigir que certifique jornadas que no observó ni interpretar su silencio fuera de cobertura como ausencia. Si un participante no figura en el roster confirmado, conservar la instrucción actual de regularizar con Coordinación; no crear personas/inscripciones desde aquí.

El calendario no se materializa como producto ilimitado personas × días. Limitar payload y renderizar por persona/día con carga acotada, sin inventar topes de negocio; fijar límites técnicos justificados en etapa 2. Fechas desconocidas en informes antiguos no generan filas sintéticas.

| Caso | Propuesta |
| --- | --- |
| Participó, horas enteras positivas | Evidencia positiva y duración declarada; elegibilidad de horas según D5 |
| Participó, horas vacías | Participación conocida, duración desconocida; finalización según D4 |
| Participó, cero | Valor distinto de desconocido; política D3 pendiente |
| No participó, horas vacías | Evidencia negativa explícita solo en esa fecha |
| No participó, horas positivas | Error de combinación; nunca borrar horas silenciosamente |
| No participó, cero | Recomendar conservar horas null/no aplicables en persistencia y mostrar —; no generar horas cero automáticamente. Política de entrada explícita por cerrar con D3 |
| Sin registrar, horas vacías | Sin evidencia concluyente; no suma ni acredita ausencia |
| Sin registrar con horas numéricas | Recomendar error de combinación: completar participación antes de atribuir duración |
| Día fuera de cobertura / fila omitida | Sin evidencia; nunca equivalente a No participó |

## 6. Evidencia y conciliación propuestas

1. Solo leer declaraciones de informes finalizados para acreditar. El borrador conserva su contenido pero no produce evidencia ni resoluciones.
2. Agrupar por salida/persona/fecha. Positiva + negativa en **el mismo día** es conflicto; positivas repetidas cuentan una vez. Positiva un día y negativa otro no son contradicción.
3. Coincidencia de horas no se suma entre 70: dos informes de 6 h producen 6 h. Valores 4 y 6 requieren conciliación, no promedio/máximo ni suma automática. Informes de turnos distintos no autorizan sumar sin evidencia explícita; modelo de turnos fuera de alcance.
4. Positiva conocida y otra fila Sin registrar no generan contradicción por sí solas. Horas conocidas junto a desconocidas se presentan con cobertura parcial; no convertir desconocido en cero ni declarar que todos los informes tienen duración conocida. Regla oficial D5.
5. Un conflicto solo de horas no borra la participación concordante. Horas oficiales permanecen pendientes donde haya contradicción relevante; los demás días conservan sus resultados.
6. Resolver exige permiso de unidad, salida vigente, versión de evidencia y motivo. Bloquear salida y revalidar dentro de la transacción, como hoy. Reintento de misma decisión/evidencia no duplica auditoría; decisión simultánea obsoleta devuelve conflicto general y conserva formulario.
7. Una evidencia revisada eliminada/modificada invalida la dimensión afectada. Nueva concordante puede conservar resolución según el mecanismo actual; nueva contraria exige revisión. Elegir Mantener pendiente no equivale a una resolución positiva o cero horas.
8. Correcciones son resoluciones con auditoría, no desbloqueo del informe ni edición destructiva. Permitir crear horas nuevas sin ninguna declaración de fuente ampliaría el producto: no se propone como facultad implícita.

### Participación de toda la salida y coexistencia

Propuesta conservadora para **informes diarios**: al menos un día acreditado permite derivar participación en la salida; días positivos y negativos diferentes no son conflicto. Para declarar No participó en toda la salida se exige cobertura completa del periodo individual relevante con negativas explícitas; si hay silencio, mantener resultado indeterminado. Recomendar que un conflicto diario de participación no resuelto deje la salida por conciliar, preservando el criterio conservador actual; los días no conflictivos pueden mostrarse como evidencia parcial. Es una propuesta, no una decisión ya aplicada.

La vista actual no debe leer cada día como un nuevo informe global, pues eso convertiría días positivos/negativos en falsos conflictos. Proponer una proyección global por informe diario para los consumidores anteriores y otra diaria para el desglose, con un único origen y sin contar ambas como participaciones distintas. El cálculo oficial debe contemplar resoluciones diarias; no basta con resumir cada informe bruto por separado cuando una contradicción fue resuelta.

Para **informes anteriores** conservar su booleano por salida, incluso los no seleccionados negativos ya finalizados. No extenderlo a cada día. Un positivo anterior y diario positivo son compatibles a nivel salida, pero solo el diario aporta días/horas. Un negativo anterior y diario positivo generan conflicto global genuino que Coordinación revisa con el flujo existente. Un positivo anterior frente a cobertura diaria completamente negativa también requiere revisión; cobertura parcial negativa no demuestra ausencia global.

Una resolución anterior sigue valiendo para su alcance y evidencia conforme a la función actual; no concede días/horas. La nueva evidencia global concordante puede conservarla; la contraria la invalida. Cuando hay resolución global vigente y conflicto diario, mostrar ambos alcances y no resolver el día por herencia. Antes de activar la etapa 4, probar esta combinación expresamente para evitar invalidación masiva por un cambio artificial de formato del snapshot. Mantener snapshots anteriores sin reescribirlos y añadir nuevas fuentes de evidencia con identidad/versiones explícitas.

No producir para un informe diario una lista legacy donde toda persona sin un positivo aparezca con `attended:false`: recrearía la ausencia implícita que se elimina en el formato nuevo.

## 7. Borrador, finalización e interacción

- Mantener endpoint/acción y ReportSaveResult/ReportSubmissionResult. Adaptación tipada explícita al payload diario, no detección de éxito por texto ni fallback que convierta petición diaria incompleta en antigua.
- Borrador valida estructura e incompatibilidades de los datos presentes; admite filas/horas finales sin completar. Guardar report/detalle/auditoría en una transacción; error conserva todos los valores y sección.
- Finalizar requiere validaciones existentes y las nuevas reglas aprobadas de completitud. El requisito actual de al menos una persona que participó debe revisarse explícitamente antes de permitir finalizar un diario con todos No participó/Sin registrar; no se suprime por comodidad. Guardar no modifica estado de la salida.
- Desktop: tabla por persona/día; móvil: tarjetas con selector de día o sección por persona. Acciones grupales solo explícitas, vista previa de alcance y confirmación de reemplazo de valores ya registrados; ninguna precarga de participación/horas.
- Reutilizar SectionWorkspace, FormFeedback, resumen navegable, revealField, error general+campos simultáneos, estado pendiente y foco prioritario. Montar o conservar datos de secciones ocultas sin guardarlos en localStorage ni tokens en telemetría.
- Al cambiar fechas, advertir sobre filas fuera del nuevo intervalo y conservarlas en el formulario hasta resolver; no descartarlas silenciosamente. No reabrir un finalizado ni introducir múltiples informes por el mismo 70/salida.

## 8. Métricas y compatibilidad histórica

Propuesta inicial: salidas acreditadas por salida/persona; días-persona de voluntariado por salida/persona/fecha; días calendario únicos de una persona por persona/fecha; horas validadas por la regla D5. Rotular cada métrica y no sustituir el contador de salidas por el de días. No inferir horas, días, certificados ni aprobación de curso de una participación histórica completada.

Horas en dos salidas de la misma persona y fecha son declaraciones diferentes sin horarios que prueben si se superponen. Detectar la coincidencia y excluirla del acumulado consolidado hasta una revisión o regla expresamente aprobada; no sumar, deduplicar por máximo, imponer un recorte o decidir que son iguales por tener mismo valor. Señalar total parcial y cantidad pendiente. Política de revisión entre salidas queda para la etapa de métricas; no bloquear los informes originales de cada salida por una coincidencia que el 70 no puede resolver.

Las 311 participaciones históricas de voluntariado y 16 de curso permanecen en sus indicadores separados, con horas/días no documentados. Cursos y colaboraciones no se suman a voluntariado por compartir persona/fecha. Esta etapa no implementa los módulos futuros de educación, colaboración o estadísticas.

## 9. Alternativas originales D1–D5 (sustituidas por la confirmación anterior)

| ID | Decisión requerida | Recomendación para confirmar, no aplicada | Etapas dependientes |
| --- | --- | --- | --- |
| D1 | Qué actividades cuentan como trabajo | Trabajo efectivo en labores; definir explícitamente reuniones, preparación, traslado y disponibilidad. Sin categorías nuevas implícitas. | Validación final, ayuda del formulario y métricas |
| D2 | Límite de horas diarias | Límite entero aprobado; 24 es solo un techo físico de validación, no una jornada institucional recomendada. No fijar silenciosamente 8/12. | Constraints/servidor y UI |
| D3 | Participó con cero horas; cero con No participó | Permitir diferenciar participación de trabajo efectivo si D1 lo justifica; pedir explicación o rechazar según criterio institucional. Para No participó recomendar horas no aplicables, no un cero imputado. | Modelo y validaciones finales |
| D4 | Completitud al finalizar | Permitir finalizar participación declarada con duración desconocida explícita y señalada; Sin registrar no se vuelve ausencia. Determinar si se admite finalizar con participación diaria pendiente o se exige completar días observados. Conservar al menos una participación positiva mientras no se autorice cambiar esa regla. | Finalización/UI |
| D5 | Cómo las horas pasan a oficiales | Opción A, menor fricción: horas enteras concordantes de informe finalizado se validan automáticamente y Coordinación interviene en conflictos. Opción B: horas siempre pendientes hasta aprobación explícita por Coordinación. Participación conserva acreditación automática concordante salvo decisión expresa distinta. | Conciliación y métricas |

No hay que reconfirmar granularidad diaria, horas enteras, ausencia de minutos/horarios, borradores sin acreditación, bloqueo final o conservación histórica. Las reglas globales y de superposición propuestas arriba deben aprobarse en el contrato antes de activar sus lectores; no son comportamientos existentes. La etapa 2 puede avanzar solo sobre piezas independientes de decisiones no tomadas.

## 10. Etapas mínimas y aceptación

| Etapa | Entrega | Pruebas/equivalencia exigidas (futuras) |
| --- | --- | --- |
| 1, esta entrega | Inventario, contrato propuesto, compatibilidad y decisiones | Referencias/enlaces revisados; evidencia estática únicamente. No marcar implementación completa. |
| 2 | Migración numerada y persistencia local sin UI | Base anterior/vacía, filas y snapshots anteriores intactos, discriminador/compatibilidad, enteros/null, duplicados, roster, fechas, rollback, versión y concurrencia; cero correo. No activar métricas todavía. |
| 3 | Formulario y consulta diarios | Errores independientes, resumen, revelado/foco, archivo si existiera en el flujo, conservación de datos, cambio de fechas, carga grupal y pending; borrador/final y modos antiguo/nuevo en desktop/celular. |
| 4 | Evidencia y conciliación diaria | Dos 70 iguales/contradictorios, periodos disjuntos, silencio, conflicto de horas sin conflicto de participación, snapshots antiguos, nueva concordante/contraria y resoluciones simultáneas. Activar nuevos cálculos junto con lectores coherentes. |
| 5 | Trayectoria y métricas básicas | No duplicar salida/día/horas, cobertura parcial, mismo día en dos salidas, cursos e historia sin desglose; permisos y totales parciales explícitos. |
| 6 | Auditoría integral local | Recorridos reales, migración/equivalencia, casos de acceso, persistencia ficticia y pruebas afectadas; build apropiado, fixtures retirados y límites de CUA/lectores/dispositivos explícitos. |

Evitar estados intermedios engañosos: no habilitar guardado de diarios finalizados para uso normal si conciliación/Trayectoria todavía los interpreta con booleanos anteriores. Las etapas locales previas son preparación/integración aislada; la activación debe ser coherente. No implementar un feature-flag genérico ni una arquitectura de operaciones nueva solo para estas etapas.

## 11. Evidencia disponible y comprobaciones de esta entrega

Pruebas existentes inspeccionadas, **no ejecutadas en esta etapa**:

- [test-volunteer-participation.mjs](../scripts/test-volunteer-participation.mjs): borradores excluidos, una salida pese a reinscripciones/informes, conflicto, motivo, versión, nuevo informe concordante/contrario e historial sin modificar fuentes.
- [test-functional-actions.mjs](../scripts/test-functional-actions.mjs): enlace/acceso, FormResult, borrador/roster, fallo de persistencia, final bloqueado, invalidaciones y ausencia de correo.
- [test-workflow-transitions.mjs](../scripts/test-workflow-transitions.mjs): versiones y finalización simultánea, auditoría única, no cierre implícito de salida.
- [report-result.test.mjs](../tests/unit/report-result.test.mjs): respuestas ambiguas/contradictorias y confirmación condicionada al estado persistido.
- [contratos del informe](contratos-informe-70.md): evidencia de etapas anteriores; no reemplaza pruebas nuevas del desglose diario.

Se revisaron migraciones vigentes por referencia, servicios, acciones, permisos, UI y consultas. No se consultó estado de una base ni proveedores. Se comprobaron enlaces locales, diff y alcance de archivos; no se ejecutaron TypeScript, build, SQL o CUA al no cambiar código. Las comprobaciones estáticas finales usan `scripts/local-env.zsh`; ninguna lectura de dotenv de producción es necesaria.

Seguimiento posterior: la [auditoría final local de etapa 6](auditoria-final-participacion-diaria.md) registra las correcciones y verificaciones nuevas del conjunto; las evidencias anteriores conservan su fecha y alcance, sin publicación.

### Decisión posterior: presentación compacta y observación individual

El usuario sustituyó el selector por casilla sí/no y horas sugeridas 8 al marcar; eliminó la observación individual y por consiguiente su obligatoriedad por encima de 12 horas. Se mantiene el rango entero 0–24. Esta decisión reemplaza esa parte de D2; las observaciones previas se conservan y las generales de la gira siguen opcionales. Véase [rediseño y evidencia local](rediseno-informe-diario-70.md#ajuste-posterior-filas-compactas-de-participación). El borrador sigue sin acreditar asistencia.

### Precarga y mínimo de horas confirmados posteriormente

Las filas nuevas se precargan marcadas/8 h únicamente según fechas individuales autorizadas; borradores previos conservan sus decisiones. Desmarcar significa No participó y horas nulas. La nueva duración informada debe ser entera 1–24, reemplazando la autorización previa de cero en D3. Los ceros históricos no se reescriben. Borradores incompletos y revisión antes de finalizar se conservan. [Reglas vigentes y evidencia](rediseno-informe-diario-70.md#precarga-según-fechas-individuales-y-mínimo-de-una-hora).
