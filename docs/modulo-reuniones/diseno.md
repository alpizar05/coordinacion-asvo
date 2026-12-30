# Reuniones: diseño y contrato — etapa 1

Estado histórico de etapa 1: análisis y documentación local, 29/12/2026, sin ejecución SQL ni código funcional en esa etapa. Posteriormente el usuario confirmó D1–D7, dejando pendiente la retención, y se implementó la [base local de etapa 2](base-y-permisos.md). La [gestión de etapa 3](gestion-coordinacion.md) se implementó posteriormente con evidencia local propia. No se publicó ni se consultaron datos reales; los archivos locales de otras tareas se conservan.

## 1. Definición y exclusiones

Definición del usuario: gestionar reuniones desde Coordinación con unidad responsable, fecha, lugar y participantes vinculados a personas voluntarias. Integrarlas con unidades y Lugares y mostrar asistencia confirmada en Trayectoria. La definición del TODO incluye título, modalidad presencial/virtual/híbrida, objetivo y acuerdos opcionales, y separación entre personas previstas y asistentes reales.

El usuario confirmó las recomendaciones D1–D7: estados programada/realizada/cancelada, permisos, visibilidad, participantes externos a la unidad, lugares libres/virtuales, correcciones y ausencia de eliminación física. La política institucional de retención sigue pendiente. Los nombres técnicos y límites propuestos se concretan en la implementación de cada etapa. Primera versión interna sin invitaciones, correo, enlaces públicos, archivos, actas adjuntas, tareas/acuerdos con seguimiento, horas ni reuniones de varios días. No crear requests, outings, registrations, informes del 70 ni participaciones históricas para representar reuniones. No importar fuentes reales ni reinterpretar la migración histórica.

## 2. Inventario del código actual

Inventario histórico al preparar etapa 1: inspección estática de archivos y referencias, sin pruebas funcionales; entonces no existía implementación de reuniones. La etapa 2 agregó los módulos meeting-*, las políticas y 0027, documentados con evidencia separada en [base y permisos](base-y-permisos.md).

| Área | Código actual | Reutilización y límite comprobado |
| --- | --- | --- |
| Autorización | [authorization.ts](../../lib/authorization.ts), [authorization-sql.ts](../../lib/authorization-sql.ts), [auth.ts](../../lib/auth.ts) | Operaciones explícitas y denegación por defecto. General, admin y unidad son roles distintos; admin no implica general. Reuniones necesita operaciones nuevas, no cambios en permisos de otros dominios. |
| Voluntariado/fichas | [ficha](../../app/coordinacion/registro/[id]/page.tsx), [volunteer-search.ts](../../lib/volunteer-search.ts), [staff-registration-queries.ts](../../lib/staff-registration-queries.ts) | volunteers.read permite general/admin; unidad no puede abrir una ficha completa por seleccionar participantes. Búsqueda de inscripciones está vinculada a una salida y no se debe invocar con una salida ficticia. |
| Unidad | Catálogo units y grants en servicios existentes; [registration.ts](../../lib/registration.ts) | Unidad del recurso no equivale a unidades de una persona. No aplicar automáticamente la elegibilidad/póliza de inscripciones a reuniones. Voluntariado General permanece obligatorio en fichas. |
| Lugares | [place-types.ts](../../lib/place-types.ts), [place-queries.ts](../../lib/place-queries.ts), [actions/places.ts](../../app/actions/places.ts) | Catálogo jerárquico y versiones existen. Ficha completa y gestión son de general. selectPlaces admite create/outing/request/historical y verifica permisos de convocatorias; NO admite reuniones. Añadir contexto autorizado específico, no simular una convocatoria ni ampliar places.read. |
| Versiones y auditoría | [place-management.ts](../../lib/place-management.ts), [registration.ts](../../lib/registration.ts) | Referencia para transacción, versión, intención de creación y before/after; no reutilizar el servicio de Lugares para guardar reuniones. audit global admite actor/acción/target/motivo; detalle estructurado puede seguir patrón place_changes. |
| Trayectoria | [volunteer-participation.ts](../../lib/volunteer-participation.ts), [participations.tsx](../../app/coordinacion/registro/participations.tsx), [histórico](../../app/coordinacion/registro/historical-trajectory.tsx) | Consulta operativa nace de registrations/outings y evidencia de informes/conciliación. Agregar lector de reuniones separado; no insertar reuniones en esas tablas ni cambiar sus totales. |
| Formularios | [form-result.ts](../../lib/form-result.ts), [feedback](../../app/form-feedback/form-feedback.tsx), ActionModal, CoordinationModal, RowActionPanel, SectionWorkspace | FormResult y checkedFormResult ya existen. Este último proyecta feedback/destino, no payload como id/version/outcome. Validar payload requerido con frontera acotada cuando sea necesario, sin casts o inferencias por mensajes. |
| Navegación | [navigation-context.ts](../../lib/navigation-context.ts), [guía](../contexto-de-navegacion.md), [menú](../../app/coordinacion/coordination-nav.tsx) | Allowlist de rutas, criterios, etiquetas y anclas explícita. Agregar reuniones allí al integrar UI; no inventar otro almacén ni almacenar personas/acuerdos/enlaces. |
| Migraciones/pruebas | [ejecutor](../../lib/schema-migrations.mjs), [guía](../migraciones-numeradas.md), tests/unit/authorization.test.mjs, tests/unit/form-result.test.mjs | Fuente única numerada; número se elige al implementar, sin modificar migraciones aplicadas. Pruebas existentes son referencias, no evidencia de reuniones. |

## 3. Modelo propuesto, sin DDL implementado

Nombres orientativos sujetos a convenciones al implementar; claves UUID, identificaciones de personas siguen como texto en su catálogo original.

| Entidad propuesta | Datos y restricciones |
| --- | --- |
| meetings | id, título, unidad responsable (referencia a units), fecha DATE sin hora, modalidad, estado, objetivo/acuerdos opcionales, datos de lugar, versión monotónica, created_by/updated_by y timestamps. Intención de creación + actor única y huella de comando para reintento seguro. |
| meeting_participants | meeting_id + volunteer_id únicos, estado de asistencia pendiente/presente/ausente, actor y fecha de confirmación/corrección. Referencia a volunteers; no duplicar ficha, teléfono, póliza ni correo. Ninguna selección implica presente. |
| meeting_changes | Reunión, operación, versión antes/después, actor, motivo cuando corresponda y cambios before/after mínimos. Atómico con mutación y audit global. No copiar fichas completas ni secretos del enlace virtual. |

FK de personas/lugares debe proteger historial, sin cascada que borre participaciones confirmadas al eliminar catálogo. Primera versión sin eliminación física de reuniones. Quitar una persona prevista elimina su relación vigente pero deja historial; quitar alguien con evidencia exige corrección auditada antes, nunca borrado silencioso. Retención y anonimización requieren política institucional separada; no implementar borrados automáticos.

Límites propuestos: título 1–200 caracteres; objetivo/acuerdos 0–10000 cada uno; descripción de lugar libre 1–500 si se autoriza; motivo 1–1000 cuando sea obligatorio. Fechas reales calendario, no Date normalizada que acepte días inexistentes. Una reunión cubre una sola fecha; no pedir entrada/salida ni derivar horas. No fijar límites artificiales de asistentes: consultar paginado y validar el lote completo sin truncarlo silenciosamente.

### Lugar y modalidad

Presencial/híbrida: elegir un lugar del catálogo o declarar texto libre explícito si D4 lo autoriza; nunca crear fichas implícitas. Virtual: sin lugar físico obligatorio. Si existe enlace, es opcional y restringido; aceptar HTTPS validado como dato, sin fetch, preview remoto o redirección del servidor. No mostrarlo en listados, Trayectoria, logs o auditoría de valores. No publicarlo ni guardar en navegador. Definir su retención antes de usar datos reales.

Al seleccionar catálogo, conservar place_id y snapshot mínimo de etiqueta/ruta (IDs/nombres), procedencia y versión de cadena. No copiar notas internas, logística ni fotos innecesarias. Revalidar autorización y elegibilidad al guardar la selección. Un cambio posterior del catálogo no reescribe la reunión. Desactivar un lugar no borra su uso histórico; mantener vínculo anterior sin permitir seleccionarlo como nuevo. Refrescar etiqueta/ruta solo con acción explícita y auditada. No crear un segundo catálogo de lugares. Unidad de la reunión no se deduce de la jerarquía.

## 4. Contratos de operación y consulta

Acciones pequeñas en app/actions/meetings.ts (propuesto): autenticar, parsear entrada runtime, ejecutar servicio, invalidar rutas después del commit y devolver resultado. Servicios/consultas de reuniones en lib con server-only donde accedan a datos; reglas puras de validación/transición sin Next/sesión ni IO. Evitar un framework de operaciones.

Comandos separados propuestos: crear, editar datos, actualizar participantes previstos, guardar asistencia, marcar realizada, cancelar, corregir estado y corregir unidad. Cada mutación recibe reunión y expectedVersion, salvo creación que recibe creationIntent. No aceptar actor, permisos ni snapshots como autoridad del cliente. Lectura de unidad actual y revalidación del catálogo en servidor.

Resultado: FormResult reutilizado, éxito explícito saved:true y payload tipado de id/version/outcome solo si lo necesita el consumidor; errores generales y varios errores independientes por campo. Claves orientativas title/unit/date/modality/placeId/placeText/participants y attendance.<volunteerId>; errores de una fila deben identificar la persona por su ID estable, no por nombre. Consultas mantienen contrato de datos/error autorizado, no se fuerzan a FormResult.

Permisos, versión obsoleta, acceso perdido y conflictos de estado son errores generales. Campos inválidos se devuelven conjuntamente. No asumir éxito con undefined, texto o saved truthy. No cerrar, limpiar, navegar ni mostrar franja hasta éxito confirmado. Operación sin cambios no genera auditoría ficticia; usar la convención vigente de resultado explícito, sin ampliar el contrato global por anticipado.

## 5. Matriz de autorización confirmada — D1/D2

| Operación | Sin sesión | General | Unidad responsable autorizada | Otra unidad | Admin sin general/unidad |
| --- | --- | --- | --- | --- | --- |
| Listar/consultar detalle y acuerdos | Denegar | Permitir | Permitir | Denegar | Denegar |
| Crear/editar/participantes/asistencia/realizar/cancelar | Denegar | Permitir | Permitir | Denegar | Denegar |
| Corregir reunión realizada y su asistencia | Denegar | Permitir con motivo | Permitir con motivo | Denegar | Denegar |
| Cambiar unidad responsable | Denegar | Permitir sobre origen/destino | Denegar, propuesta inicial | Denegar | Denegar |
| Buscar personas mínimas para reunión | Denegar | Permitir | Permitir para recurso/unidad autorizada | Denegar | Denegar |
| Seleccionar lugar mínimo | Denegar | Permitir | Permitir para recurso/unidad autorizada | Denegar | Denegar |
| Ver ficha completa de persona o lugar | Según política existente; no ampliarla por este módulo | Según política existente | Sin nuevo acceso | Sin nuevo acceso | Según política existente |
| Ver reuniones confirmadas en Trayectoria | Denegar | Permitir | Sin acceso nuevo a ficha completa | Sin acceso nuevo | D2 confirmado: proyección mínima sin acuerdos/enlace; [etapa 5 local](trayectoria.md) implementada |

Operaciones orientativas meetings.read/create/update/participants/attendance/transition/change-unit/select-volunteers, añadidas explícitamente a la matriz central al implementar. Autorización de consulta y escritura por recurso, no solo layout; filtros recibidos no amplían alcance. Revalidar grants desde PostgreSQL durante la mutación según patrones existentes, sin caché entre peticiones.

Buscador mínimo de personas: exigir contexto de creación con unidad autorizada o reunión existente; respuesta ID/nombre y, solo si hace falta, unidades. No devolver identificación completa, contactos, póliza, salud o emergencias. Búsqueda acotada/paginada y sin endpoint de descarga indiscriminada. Seleccionar personas de otras unidades no concede acceso a sus fichas ni cambia sus unidades.

## 6. Estados y evidencia confirmados — D5/D6

- Crear guarda programada. No hay borrador persistente nuevo; formulario incompleto permanece local hasta validarlo.
- Programada permite edición, participantes previstos y preparar asistencia. Solo realizada + presente acredita; ningún valor por defecto es presente.
- Programada → realizada: confirmar explícitamente fecha no futura en Costa Rica y revisar lista de asistencia. Propuesta: permitir pendientes para no inventar ausencias; advertir cuántos faltan. Lista vacía se rechaza al realizar.
- Programada → cancelada: motivo obligatorio; conservar lista y cualquier evidencia registrada, pero excluirla de acreditación.
- Realizada: correcciones de datos/asistencia con motivo obligatorio, auditoría y versión. Agregar persona omitida requiere selección y estado explícito, no presente automático. Fecha/unidad/lugar no cambian sin corrección explícita.
- Realizada → cancelada: solo como corrección excepcional con motivo; avisar cuántas acreditaciones dejarán de contar. Conservar evidencia, sin borrarla.
- Cancelada → programada: propuesta de posponer reapertura fuera de primera versión; si se aprueba, no reutilizar asistencia como acreditación automática. Realizada → programada también queda fuera del flujo ordinario.

No conciliar reuniones con los informes del 70 ni usar sus resoluciones: la evidencia de reuniones tiene autoridad y ámbito propios. No inferir participación por nombre, por pertenencia a unidad, por fecha transcurrida o por invitación.

## 7. Concurrencia, auditoría e idempotencia

Bloquear reunión y comprobar expectedVersion dentro de transacción; ordenar IDs de participantes al bloquearlos. Releer autorización, unidad, personas y lugar; respetar el orden de locks/grants/catálogo existente al integrar Lugares, revisándolo contra sus mutaciones para evitar inversión. No mantener locks durante IO externo: el módulo no necesita Graph ni otras llamadas externas.

Guardar datos/participantes/asistencia, versión, detalle before/after y auditoría en una transacción; rollback completo si falla cualquiera. Crear con intención durable y huella: repetición idéntica devuelve el resultado previo autorizado, payload distinto con misma intención es conflicto. Ediciones reenviadas con versión anterior no se aplican otra vez; pedir recarga/revisión, sin nuevo intento automático tras resultado incierto. Revalidar autorización incluso para reproducir un recibo de creación. No prometer exactamente una vez global.

Motivos en corrección/cancelación; no incluir acuerdos completos, datos médicos ni URLs privadas en audit global. Si la auditoría estructurada necesita valores de acuerdos, definir acceso/retención antes de producción y minimizar el contenido conservado. Fallos posteriores al commit no prueban ausencia de escritura: UI debe decir no confirmado y ofrecer consulta/revisión, sin reenvío automático.

## 8. Coordinación y experiencia

Rutas propuestas /coordinacion/reuniones, /nueva y /[id]. Listado con título/fecha/unidad/lugar/estado y asistentes confirmados separados del total previsto. Filtros buscar/unidad/desde/hasta/estado, orden fecha descendente estable y paginación propuesta 25; rangos invertidos marcan Hasta y conservan criterios. Nueva paginación propia del módulo, sin introducirla en otras listas.

Detalle: datos, participantes/asistencia y historial con acuerdos según permiso. Crear/editar reutiliza SectionWorkspace si la longitud lo justifica, no inventar pasos. Selector de personas con selección múltiple visible y búsqueda; siempre pendiente al agregar. Confirmación de realización/cancelación con alcance y consecuencias concretas. No confundir cierre del modal con guardado.

Desktop: tabla y Gestionar compacto; móvil: lista compacta y panel inferior. Botones verde/blanco, cierre sutil y destructivas rojas cuando proceda. Reutilizar ActionModal, CoordinationModal, RowActionPanel y feedback; no crear versiones paralelas. Estados vacíos sin reuniones/resultado/sin permiso/fallo de carga diferenciados. Sin mostrar datos obsoletos como confirmados tras fallo de consulta.

Errores múltiples y generales, resumen navegable y campos revelados antes del foco; datos/selecciones intactos al fallar. Mantener inFlight/pending/finally y bloquear cambio de operación/cierre durante guardado. Retornar foco al disparador salvo traspaso a otro diálogo. Confirmación temporal únicamente tras guardado confirmado. No guardar formularios, participantes, acuerdos ni enlaces en localStorage/sessionStorage.

Ampliar allowlists, etiquetas, criterios y anclas `reunion-UUID` del contexto existente. Recorridos lista → reunión → persona → reunión → lista y Trayectoria → reunión → Trayectoria, solo cuando la política permita cada destino; sin enlace a ficha no autorizada. Conservar filtros/página/posición y priorizar foco de error. Búsquedas libres solo memoria como en el patrón vigente; entradas directas con breadcrumb habitual, destinos internos validados y sin ciclos.

## 9. Trayectoria

Consulta específica de reuniones por volunteer_id, filtrada en servidor: estado realizada y asistencia presente. Unicidad persona/reunión antes de agregar; no sumar filas de auditoría. Contador propio «Reuniones asistidas» y filas fecha/título/unidad/lugar snapshot; no alterar voluntariado, cursos, colaboraciones, días-persona ni horas. Cancelación/corrección se refleja al releer sin borrar historia.

No usar volunteerParticipations ni vistas SQL de asistencia operativa para fabricar filas de salidas. Añadir sección o filtro propio en la ficha existente; conservar historia conciliada y sus conteos. Metadatos mínimos para general/admin si D2 lo aprueba; detalle enlazado solo con meetings.read sobre la reunión. Admin no obtiene acceso a acuerdos ni a enlace virtual por ver la ficha. Coordinación de unidad no obtiene acceso nuevo a Trayectoria/ficha completa por organizar una reunión.

## 10. Decisiones confirmadas por el usuario

| ID | Decisión | Recomendación confirmada | Alcance afectado |
| --- | --- | --- | --- |
| D1 | Gestión general y por unidad | General todas; unidad solo sus reuniones; admin solo no gestiona. Cambio de unidad exclusivo de general, con motivo al estar realizada. | Políticas y casos de uso de escritura. |
| D2 | Visibilidad entre unidades y en Trayectoria de Administración | Sin lectura transversal para unidad. General ve todo; admin ve solo metadatos de reuniones acreditadas en ficha, sin acuerdos/enlaces ni acceso automático al detalle. | Consultas, DTO y links. |
| D3 | Selección de voluntariado externo a la unidad | Permitir cualquier ficha existente mediante buscador mínimo autorizado; sin exigir póliza ni alterar unidades. Sin crear personas desde reunión. | Selector y validaciones de participantes. |
| D4 | Lugares no catalogados y virtuales | Catálogo preferido; texto libre explícito permitido para presencial/híbrida, sin alta implícita. Virtual sin lugar físico; enlace opcional restringido. | Campos, validación y selector. |
| D5 | Realizar con asistencia incompleta | Permitir pendientes con advertencia y al menos una persona prevista; solo presentes acreditan. No realizar en fecha futura. | Transición y reglas de Trayectoria. |
| D6 | Correcciones, cancelación y reapertura | Corrección por responsables autorizados con motivo; realizada→cancelada excepcional con confirmación de impacto; sin reapertura en primera versión. Evidencia conservada. | Estados y auditoría. |
| D7 | Archivo, eliminación y retención | Sin eliminación física ni archivo funcional adicional en primera versión; filtros por estado/fecha. Retención institucional pendiente, sin limpieza automática. | Política antes de datos reales/eliminación; no impide prototipo local sin borrados. |

D1–D7 fueron confirmadas expresamente por el usuario antes de etapa 2. D7 confirma ausencia de eliminación física y mantiene pendiente únicamente la política institucional de retención. No se requieren decisiones de adjuntos, invitaciones u horas para esta primera versión. La confirmación no autoriza publicación ni uso de datos reales.

## 11. Etapas y aceptación mínima

1. Diseño actual: inventario contrastado, modelo propuesto y decisiones explícitas. Completado documentalmente; sin verificación funcional.
2. Modelo/persistencia: migración aditiva numerada elegida en ese momento, sin seeds reales; pruebas de upgrade con datos previos intactos, unicidad persona/reunión, reintento de intención, errores independientes, permisos y rollback de auditoría, concurrencia y versiones. Solo base desechable.
3. Gestión UI: listado/detalle/crear/editar/previstos, selector mínimo de personas y contexto Lugares. Consumidores reales desktop 1366×900 y móvil 390×844; controles visuales/foco/errores/conservación/regreso.
4. Asistencia/estados: probar parciales, correcciones/cancelación, evidencia conservada, dos ediciones simultáneas y ausencia de acreditación indebida. Fecha y reloj inyectables en reglas puras; tiempo de servidor como autoridad.
5. Trayectoria: consulta separada, presente+realizada, deduplicación, permisos por proyección, correcciones, cero impacto en otras categorías y navegación multinivel.
6. Cierre local: tipos, lint/formato, suites afectadas y build; CUA y SQL separados; retirar fixtures y documentar controles no ejecutados. Sin publicación automática.

Pruebas de autorización: sin sesión, rol insuficiente, unidad ajena, grants revocados tras abrir, cambio de unidad, UUID ajeno/manipulado, búsqueda de personas sin contexto y acceso directo a acuerdos/enlace. Unitarias: fechas reales/invertidas, modalidades, vacíos, duplicados y transiciones aprobadas. Contratos: saved inválido/contradictorio, payload requerido y rechazo inesperado sin falso éxito. Integración: atomicidad y reintentos, sin cambios en unidades/pólizas/inscripciones/salidas/correo. UI: teclado/Escape/foco inicial-retorno/ARIA, resumen de errores, pending/doble clic y reintento. Lectores hablados, dispositivos físicos, motores alternativos e infraestructura se registran aparte.

En cada etapa activar scripts/local-env.zsh y verificar destino antes de escribir; esta etapa no ejecutó pruebas ni creó bases para fabricar evidencia. No marcar la tarea superior del módulo como completa por disponer de este documento.

## Próximos tres pasos

1. Etapa 4 implementada y verificada en el alcance local de [asistencia y estados](asistencia-estados.md); mantener pendientes sus controles visuales ampliados.
2. [Trayectoria de etapa 5](trayectoria.md) implementada localmente: presente + realizada, proyección mínima y verificaciones separadas; conservar los límites pendientes.
3. [Cierre local de etapa 6](auditoria-final.md) realizado; resolver retención institucional y controles pendientes antes de datos reales/publicación autorizada.
