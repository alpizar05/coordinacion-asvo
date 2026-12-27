# Prompts por etapas — módulo de Lugares ASVO

Paquete de planificación: no implementa el módulo ni autoriza ejecutar todas sus etapas de una vez. Copiar un prompt por turno, revisar su entrega y continuar con la etapa siguiente cuando corresponda. Los TXT individuales son autocontenidos e incluyen las restricciones comunes. La etapa 7 depende de la existencia del módulo de contactos; si falta, se documenta y permanece pendiente sin impedir auditar el resto.

Orden: 1 diseño → 2 base/permisos → 3 gestión → 4 convocatorias → 5 logística → 6 fotos → 7 contactos (condicional) → 8 auditoría.

La migración de datos permanece pausada. Solo se autoriza en estos prompts el trabajo local y, para pruebas/esquema del módulo, bases desechables ficticias; no la base persistente de trabajo ni Neon. Ningún prompt autoriza publicar, importar datos históricos o realizar operaciones reales de proveedores.

## Restricciones que acompañan cada prompt

Trabajá en ASVO exclusivamente sobre la etapa indicada. Antes de modificar, leé AGENTS.md, README, TODO y la documentación de las etapas de Lugares que ya estén implementadas. Contrastá documentación, código, pruebas y diff local; preservá los cambios previos. No des por implementado algo porque esté en un prompt ni repitas trabajo ya resuelto. Para cambios de Next.js, consultá las guías pertinentes de la versión instalada.

Restricciones comunes:
- Solo código, pruebas y documentación locales. No publicar, desplegar, subir a GitHub, activar workflows, instalar servicios ni modificar proveedores/permisos reales.
- La migración histórica de datos permanece PAUSADA. No retomarla, leer o transformar su lote para poblar Lugares, ejecutar sus comandos, importar datos reales ni modificar su código o marcas. Este módulo no resuelve ni sustituye su literal de unidad pendiente.
- Activar scripts/local-env.zsh y verificar los runtimes fijados antes de las comprobaciones. Si hacen falta escrituras, usar únicamente PostgreSQL local desechable, validando host, puerto y base autorizados antes de conectar; nunca la base local persistente de trabajo ni Neon/beta. No cargar .env.production.local ni credenciales reales. Las migraciones de esquema nuevas solo se ejecutan en esas bases desechables.
- Fixtures exclusivamente ficticios de pruebas. Graph, correo y cargas simulados, sin llamadas externas reales. No enviar notificaciones ni ejecutar limpieza real de fotografías. Retirar fixtures de ejecución sin borrar evidencia reproducible.
- Conservar permisos actuales, unidades, reglas de cupos/espera, estados, auditoría, notificaciones, informes del 70, herencia de series, formularios y contexto de navegación. Un lugar geográfico no es una unidad de coordinación; no usar su jerarquía para conceder acceso.
- Reutilizar FormResult, checkedFormResult y los componentes vigentes de errores, foco y confirmación. Mantener datos/archivos tras errores; los conflictos generales no son errores artificiales de campo y la franja temporal es solo para éxito confirmado.
- Acciones de servidor pequeñas, políticas compartidas, autorización y validación en ejecución en cada operación; concurrencia y auditoría dentro de la transacción. No crear framework genérico, otro sistema de componentes, bus de eventos o refactorización transversal.
- Ejecutar tipos, lint/formato y pruebas apropiadas si cambia código; compilación aislada sin proveedores cuando corresponda. Separar unitarias, integración local, simulación UI, persistencia confirmada y CUA. No afirmar verificación visual o accesibilidad integral si no se ejecutó. Si CUA no está disponible, documentar el bloqueo sin inventar evidencia.
- Al finalizar cada etapa, actualizar README, TODO y su informe en docs/modulo-lugares, indicando qué se implementó, qué se verificó, qué falta y cómo retomar. No completar el módulo entero ni los controles pendientes a partir de una etapa parcial. No modificar AGENTS.md ni reglas de Codex.


## 01-diseno — Diseño y contrato del módulo

Diseñá el módulo de Lugares antes de implementarlo. Esta etapa es de análisis y documentación; no modificar código funcional, ejecutar SQL, migraciones o conectores.

Revisá lib/authorization.ts, lib/authorization-sql.ts, los módulos app/actions, convocatorias individuales, bloques/series, lib/outing-creation.ts, outing-editor.ts, outing-series.ts, outing-inheritance.ts, logística, fotos y navegación. Leé docs/autorizacion.md, docs/migraciones-numeradas.md, docs/carga-de-fotografias.md, docs/contexto-de-navegacion.md y docs/reevaluacion-refactorizacion.md. Los documentos históricos se contrastan con código actual.

Definición funcional:
1. Lugares es un catálogo gestionado desde Coordinación por Coordinación general: crear, editar, organizar, activar/desactivar, gestionar logística, fotos y asociaciones de contactos. Administración sola o Coordinación por unidad no obtienen permisos de gestión del catálogo por analogía.
2. Un lugar tiene tipo y un lugar superior opcional: jerarquía de varios niveles y ramificaciones, sin ciclos ni autorreferencia. Ejemplo conceptual propuesto por el usuario: ACG → Parque Nacional Rincón de la Vieja → Sector Pailas; ACG → Reserva Bahía Junquillal. No tratarlo como inventario oficial ni cargar esos ejemplos.
3. Cada nodo conserva su ficha y puede ser destino. La relación de pertenencia no implica herencia automática de información, permisos, unidad o datos personales.
4. Diseñar nombre/tipo, descripción/ficha técnica, ubicación, logística de transporte/alimentación/hospedaje/equipo, estado, versión y procedencia. Identificadores estables; nombres no son claves únicas globales. Definir controles de posibles duplicados sin fusionar por similitud. Ubicación desconocida se conserva como desconocida; validar coordenadas si existen.
5. Proponer un lugar superior directo por lugar en esta primera versión; no introducir pertenencia múltiple. Evitar limitar los niveles a ASP/sector ni confundir organización con lugar físico. Los nombres alternativos no crean otra entidad.
6. Definir ciclo de vida: sin eliminación física desde UI; desactivar conserva hijos, referencias y fotos. Un lugar bajo un ancestro inactivo no se ofrece para nuevas selecciones; no se reescriben estados de descendientes ni convocatorias históricas. Reubicar/reactivar requiere validar la cadena completa. Las operaciones sobre lugares independientes siguen disponibles.
7. Separar tres niveles de datos: lugar (incluidos superiores como fuentes explícitas), convocatoria común y salida/bloque. Elegir copias/versiones identificadas (snapshots) y actualización explícita de campos para no alterar convocatorias previas al cambiar una ficha, nombre o ubicación jerárquica.
8. Revisar cómo representar selección común y personalización por bloque con el sistema actual, sin inventar otro concepto de serie. Una convocatoria individual conserva edición directa.
9. Proponer permiso de gestión para general y una consulta mínima de selección de lugares activos dentro de formularios autorizados de creación/edición de convocatorias para quienes ya puedan gestionarlas. Esa consulta no concede acceso al catálogo completo, contactos internos ni otras unidades. Documentar la matriz operación/rol/recurso y denegar por defecto; no implementar ampliaciones ajenas al módulo.
10. Contactos: revisar si existe su módulo. No crear aquí un padrón paralelo; proponer asociación futura reutilizable y registrar la dependencia si todavía falta. Separar información pública y operativa interna antes de mostrar datos en PDP o vista del 70.

Entregá docs/modulo-lugares/diseno.md con inventario y correspondencia a código, modelo/relaciones, matriz de permisos, reglas de jerarquía/ciclo de vida, fuente de verdad y snapshots, límites transaccionales y orden de bloqueos, contratos y validación, diseño desktop/celular, etapas/migraciones locales necesarias y criterios verificables. Identificá decisiones de producto aún abiertas; no inventes su aprobación. Las decisiones reversibles coherentes con lo indicado pueden quedar como propuestas explícitas. No implementar las etapas siguientes.

## 02-modelo-permisos — Modelo local, jerarquía y autorización

Implementá la base del módulo siguiendo docs/modulo-lugares/diseno.md. Trabajá solo en modelo, validaciones, políticas y casos de uso/consultas necesarios; no implementar todavía pantallas o integración con convocatorias.

1. Revisá las migraciones existentes y creá la siguiente migración numerada aditiva que corresponda, sin fijar el número por este prompt ni modificar checksums anteriores. No cambiar schema.sql como segunda fuente de verdad. Verificá desde cero y sobre un esquema local anterior con datos ficticios preservados; sin ejecutar adopción o migraciones sobre un destino real.
2. Persistí lugares con ID estable, tipo, padre opcional, datos propios de ficha/logística, estado y versión según diseño. No crear tipos/unidades ni filas reales por seed implícito. Las relaciones de fotos/contactos se añadirán cuando corresponda; no adelantar implementaciones completas.
3. Autorización central para consulta/gestión de catálogo por general y selección mínima contextual para gestores de convocatorias según matriz. Admin sin general, usuario de unidad y público no pueden mutar Lugares. No depender del layout ni cachear principal entre usuarios.
4. Implementá creación, edición, reubicación, activación y desactivación, validación de campos y resultados tipados con errores independientes. Versión obsoleta y permisos son generales. Sin borrado físico y sin cascadas destructivas.
5. Validá existencia del padre, autorreferencia y ciclos de cualquier longitud en servidor. Elegí serialización/bloqueo transaccional coherente para que dos movimientos simultáneos no creen un ciclo: una comprobación aislada de ancestros no basta. Revalidá versiones y permisos tras adquirir los bloqueos y documentá su orden.
6. Calculá elegibilidad por la cadena activa para nuevas selecciones, sin cambiar estados de hijos al desactivar un superior. Mantener consultas autorizadas de referencias antiguas aunque ya no sean elegibles. No reescribir convocatorias o snapshots al mover/renombrar/desactivar un lugar.
7. Auditoría atómica de operaciones y cambios antes/después necesarios, sin datos sensibles innecesarios; fallos revierten la operación. No duplicar auditoría ante un resultado sin cambios ni prometer idempotencia entre solicitudes sin diseñarla.
8. Colocar políticas, reglas puras, servicios y consultas según las convenciones funcionales existentes, con adaptadores de servidor cuando hagan falta. No realizar cargas Graph ni notificaciones.

Pruebas: árbol de varios niveles y hermanos; nombres iguales en ramas distintas; padre inexistente, ciclo directo/indirecto y dos movimientos concurrentes; versiones obsoletas, rollback de auditoría; elegibilidad con ancestros inactivos, reactivación y reubicación; llamadas directas sin sesión, admin solo, general y unidad; DTO mínimo del selector. No sustituir las reglas transaccionales por dobles en integración. Usar PostgreSQL desechable y comprobar el destino.

Documentá esquema, migración, evidencia y límites en docs/modulo-lugares/base-y-permisos.md. No habilitar gestión UI ni modificar permisos reales.

## 03-gestion — Gestión desde Coordinación

Implementá la gestión de Lugares por Coordinación general sobre la base verificada. Revisá los informes de diseño/base antes de tocar consumidores.

1. Incorporá la opción Lugares en la navegación de Coordinación para general y protegé todas sus rutas, consultas y acciones en servidor. No mezclarla con Administración ni conceder acceso de gestión a admin solo o unidad.
2. Crear listado, búsqueda, filtros por tipo/estado y ficha con ruta jerárquica. Usar un listado buscable con contexto de jerarquía para que un árbol grande no obligue a abrir todas sus ramas; navegación jerárquica accesible complementaria si aporta valor. No traer el catálogo completo al cliente ni añadir paginación artificial: decidirla con criterio consistente y pruebas de consultas.
3. Formularios de alta/edición de los campos ya disponibles: identificación, lugar superior, descripción/ficha, ubicación y logística. Mostrar qué datos son propios, sin aparentar herencia aún no implementada. Permitir elegir cualquier nivel válido, padre vacío y reubicación con explicación del alcance sobre la estructura, sin reescribir historia.
4. Activación/desactivación con confirmación clara del efecto sobre nuevas selecciones de descendientes; nunca ofrecer eliminación física ni cambiar cascadas de estados. Conservar lectura e historial de nodos inactivos.
5. Reutilizar componentes vigentes: principal verde, secundarias blancas, cierre sutil, destructivas rojas cuando sean realmente destructivas; amarillo solo para avisos justificados. Tablas desktop/listas compactas móvil; filtros móviles en modal y etiquetas sutiles. Gestionar conserva menú compacto desktop y panel inferior móvil cuando corresponda.
6. Usar FormResult/checkedFormResult, resumen de correcciones, errores junto al campo, aria-invalid/describedby e IDs únicos. Revelar sección antes de enfocar; conservar datos, selección de padre, formulario abierto y pestaña ante errores/conflictos. inFlight/pending/finally bloquean duplicación y recuperan controles. No mostrar éxito para respuestas desconocidas.
7. Reutilizar la base de contexto para lista → ficha → regreso, filtros/criterios en URL y posiciones mínimas permitidas. No guardar fichas, formularios, contactos o búsquedas libres en almacenamiento persistente. Priorizar foco del error y no competir con Atrás/Adelante.
8. No mostrar botones de fotos/contactos que parezcan funcionales si sus etapas no existen. No implementar otro módulo o contenido ficticio dentro del producto para llenar secciones.

Verificar con consumidores reales y datos locales ficticios en desktop y celular: búsqueda/filtros, alta, edición, movimiento, activación, datos inválidos múltiples, conflicto, pending, doble clic, descarte/cierre, teclado, foco y regreso contextual. Separar simulación y commit local confirmado. Las pruebas de política incluyen acceso directo sin autorización aunque el menú esté oculto.

Documentar en docs/modulo-lugares/gestion-coordinacion.md y actualizar la matriz visual con evidencia real y límites de CUA/lectores/dispositivos.

## 04-convocatorias — Selección de lugares y preservación de convocatorias

Integrá la selección de lugares en creación/edición de convocatorias individuales, nuevos bloques y datos comunes de series. No implementar todavía la reutilización completa de logística ni las fotos; usar la base y los contratos de las etapas previas.

1. Revisar solicitudes organizativas requests, salidas outings y agrupaciones manuales actuales: no tratarlas como entidades equivalentes ni crear otra serie por seleccionar un lugar.
2. Añadir vínculos opcionales y snapshots/versiones según el diseño mediante una migración numerada local aditiva. Los registros anteriores conservan sus textos y vínculos nulos; no vincularlos por nombre, fecha o similitud ni leer el lote histórico para hacer backfill.
3. En formularios autorizados, buscar lugares elegibles por nombre y ruta, distinguibles aunque compartan nombre. Seleccionar ASP, sector o sitio independiente en cualquier nivel. El selector respeta el alcance de consulta mínimo y no expone datos internos de otras operaciones.
4. Al seleccionar, revisar el nombre/lugar propuesto y guardar la relación, su versión y la ruta/nombre congelados en la convocatoria o bloque correspondiente. No alterar título, unidad, fechas, estado, cupo o permisos por inferencia. La unidad sigue elegida y validada por las reglas vigentes.
5. Mantener compatibilidad de texto libre existente; no hacer obligatorio vincular todos los lugares históricos para editar otros campos. Cambiar o retirar una asociación debe ser explícito, conservar el texto aprobado y registrar procedencia/auditoría según diseño, sin modificar el catálogo.
6. Diferenciar lugar común de una serie y personalización de un bloque reutilizando herencia/overrides actuales. Individuales continúan editables directamente, sin Personalizar este bloque. Cambios comunes conservan la elección explícita de bloques y autorización sobre todos los afectados.
7. Consultar y revalidar lugar, ancestros activos, versiones y permisos dentro de una transacción corta. Un cambio entre selección y guardado devuelve conflicto general conservando el formulario, no una sustitución silenciosa por la ficha nueva. Mantener el orden de locks existente y documentar nuevas dependencias.
8. Un lugar desactivado después de usarse no invalida el historial ni bloquea correcciones no relacionadas de la convocatoria. No permitir nuevas asociaciones a lugares no elegibles. Nunca reconstruir nombres históricos con un JOIN al nombre actual como única fuente de presentación.
9. Conservar documentos/fotos preparadas, errores, contexto, filtros y navegación. Las operaciones existentes conservan sus notificaciones; seleccionar un lugar no añade mensajes nuevos ni dispara acciones sobre salidas anteriores.

Probar alta individual, varios bloques, vínculo a serie existente, edición individual, override de un bloque, alcance común parcial, texto libre anterior, lugar movido/renombrado/inactivo y conflicto concurrente. Verificar que cambiar el catálogo no modifica convocatorias guardadas. Ejecutar regresión de creación/edición/series y formularios con fotos ya existentes, sin Graph real.

Documentar correspondencia/snapshots y evidencia en docs/modulo-lugares/integracion-convocatorias.md. Mantener separados los pendientes de logística/fotos/contactos.

## 05-logistica — Reutilización explícita de información y logística

Implementá la reutilización explícita de datos del lugar y sus superiores en convocatorias/salidas, respetando los snapshots y la herencia de series ya verificados.

1. Diseñar y ejecutar en UI una selección revisable de datos a incorporar: descripción, recomendaciones, acceso, transporte, alimentación, hospedaje y equipo cuando exista un campo aprobado para ello. No introducir campos ajenos para completar un TODO general de logística.
2. Mostrar para cada propuesta el valor actual, el propuesto y su procedencia (lugar concreto o superior, versión). Pertenencia no implica herencia: no mezclar automáticamente textos de todos los ancestros ni tomar al superior más cercano sin una regla explícita del diseño. Desconocido, sin personalización y vacío intencional deben distinguirse.
3. Solo los campos seleccionados se copian; desmarcados y personalizaciones permanecen. Mantener datos propios de la salida: horas/puntos de encuentro, transporte coordinado, espacios ofrecidos por participantes y disponibilidad concreta no se deducen de capacidad o instalaciones del lugar.
4. Actualizar una ficha, foto, nombre o jerarquía del catálogo nunca reescribe convocatorias previas. Ofrecer revisión explícita de información vigente cuando corresponda, con diferencias, alcance y confirmación; no crear notificaciones automáticas ni una sincronización en segundo plano.
5. Revalidar versiones de todas las fuentes seleccionadas, cambios en la cadena jerárquica, permisos de unidad y bloques afectados al guardar. Conflictos conservan selecciones/datos y obligan a revisar nuevas diferencias; no aplicar automáticamente la versión más reciente.
6. Preservar la precedencia aprobada: fuente de lugar elegida → copia común de convocatoria → personalización explícita del bloque. No sumar un nuevo mecanismo que compita con outing_overrides u otros contratos actuales. Respetar edición individual directa.
7. Mostrar la información efectiva en Información/Logística, resumen de próximas salidas, PDP y vista del 70 según sus permisos. Publicar únicamente los campos aprobados para público; contactos internos, instrucciones restringidas y notas de gestión no deben filtrarse a HTML, JSON, imágenes, caché o enlaces públicos.
8. En lugares inactivos, conservar snapshots de salidas previas. La disponibilidad actual se ofrece para una nueva revisión autorizada, sin alterar el relato histórico de lo que se acordó en su momento.

Pruebas: reutilización desde lugar/superior con varios niveles, no herencia implícita, campos vacíos y borrado intencional autorizado, cambios de fuente, personalización de bloque, actualización común por alcance, conflictos de cadena/versiones y preservación de snapshots. Verificar logística real y vista del 70/publicación con usuarios ficticios, accesibilidad y contexto de regreso; sin comunicaciones reales.

Documentar campos públicos/internos, precedencia, auditoría y evidencia en docs/modulo-lugares/logistica-y-snapshots.md. No adelantar fotos ni el módulo de funcionarios.

## 06-fotografias — Fotografías de lugares y reutilización segura

Implementá fotografías de Lugares e incorporación explícita a convocatorias, reutilizando PhotoDialog y el ciclo de carga existente. Leé docs/carga-de-fotografias.md, docs/actualizacion-modal-fotos.md y las auditorías posteriores; contrastá consumidores actuales.

1. Coordinación general gestiona las fotos del catálogo; los gestores de convocatorias solo reutilizan las referencias autorizadas por el selector y sus permisos de destino. No ampliar photos.manage para que Coordinación por unidad pueda modificar el catálogo.
2. Referencias a originales existentes, derivados, descripción accesible, crédito, autorización de uso, portada y orden. Evitar una nueva carga del mismo original por cada lugar o convocatoria. Aplicar límites aprobados del diseño y conservar el máximo vigente de fotos de convocatoria.
3. Guardar fotos propias y ofrecer las del superior identificando su origen; no asignarlas automáticamente por pertenencia o similitud de ubicación. La persona elige, revisa orden/portada y confirma. Cambiar la galería del lugar no cambia las fotos ya aprobadas en salidas.
4. Extender el mecanismo de referencias/snapshots compatible con convocatorias/series, sin duplicar el ciclo de uploads ni crear otro proveedor. Autorizar antes de recuperar bytes/cargar. IO externo fuera de transacciones con locks; confirmación corta con revalidación de permisos, versión y límites.
5. Preservar archivos/metadatos, errores por fotografía y estado de la pestaña al fallar. Bloquear pestañas, envíos y cierre/descarte mientras está pendiente; recuperar controles tras error. Éxito solo cuando el contrato confirme preparación o persistencia según su flujo, sin confundirlas.
6. Ampliar de forma coherente las comprobaciones de referencias y protecciones de la limpieza compensatoria para contar fotos de Lugares y snapshots, incluidas referencias inactivas/históricas. Desactivar lugar o retirar una asociación no autoriza a borrar el original. No ejecutar el limpiador real.
7. Revisar endpoints de lectura y política de fotos públicas: una referencia en el catálogo interno no hace público el original ni la ficha. Servir solo derivados/metadatos autorizados de la convocatoria que los publica; no filtrar credenciales, rutas privadas o contactos internos.
8. Migraciones nuevas solo locales si hacen falta. Conservar Gallery, PhotoDialog, estilos verdes/blancos, validaciones existentes, créditos/autorizaciones y herencia de bloques; sin cambio de proveedor/caché pública ajeno al alcance.

Usar exclusivamente Graph simulado: retrasos, timeout incierto, fallo de persistencia, permisos revocados, conflictos concurrentes, límites, reintentos y originales compartidos por lugar/ancestro/convocatoria. Confirmar que no se duplica referencia/auditoría en los casos cubiertos y que la compensación nunca elimina un original referenciado. CUA con consumidores reales desktop/móvil, archivo retenido, cambio de pestaña bloqueado y reintento.

Documentar decisiones, consumidores y evidencia en docs/modulo-lugares/fotografias.md. No hacer cargas ni borrados reales en SharePoint.

## 07-funcionarios-condicional — Asociación de funcionarios — etapa condicionada

Revisá e implementá la asociación de funcionarios/contactos a Lugares solo si existe una base de contactos adecuada y verificada. No implementar por este prompt el módulo completo de funcionarios ni un catálogo duplicado dentro de Lugares.

1. Comprobar primero si el módulo de contactos del TODO ya existe. Si no existe, entregar docs/modulo-lugares/dependencia-funcionarios.md con el contrato propuesto, campos, permisos, criterios de aceptación y dependencia; mantener esta funcionalidad pendiente. No crear botones aparentemente operativos, mocks de producción o relaciones sin integridad para fingirla terminada. Continuar con la auditoría final de lo que sí esté implementado.
2. Si existe, reutilizar sus identificadores/políticas. Un contacto puede asociarse a varios lugares y un lugar a varios contactos; registrar función, institución cuando corresponda, principal/alternativo, vigencia y fuente/verificación sin inventar fechas o autorizaciones.
3. Coordinación general puede gestionar la asociación por el permiso de Lugares. Eso no concede permiso para corregir la ficha maestra del contacto si su módulo exige otro rol. Validar ambas operaciones por separado en servidor.
4. Mostrar contactos propios y del superior diferenciados; no heredar ni publicar automáticamente datos personales por la jerarquía. Permitir seleccionar explícitamente quién atenderá una salida.
5. Al usar un contacto en una convocatoria/salida, preservar el contacto efectivo y los datos mínimos autorizados/versionados de esa ocasión. Cambios posteriores de funcionario, institución, lugar o teléfono no reescriben informes/salidas previas. Mantener contacto de texto de registros anteriores sin autoasociaciones por nombre.
6. Distinguir datos internos de los compartibles con participantes/público; no deducir autorización de difusión por tener un correo institucional. No enviar mensajes de invitación, notificación o verificación como efecto de asociar.
7. No aplicar retención/borrado automático. Desactivar asociaciones conserva historia; revalidar versiones, vigencia y recursos al guardar y auditar cambios atómicamente.

Si la implementación es posible, probar relaciones múltiples, contacto alternativo, cambios de vigencia, snapshots, versiones obsoletas, permisos insuficientes, acceso directo y ausencia de exposición pública. Graph/correo simulados; persistencia solo en base local desechable. Verificar UI real, errores, foco y navegación donde haya cambios.

Entregar evidencia en docs/modulo-lugares/funcionarios-asociados.md o el informe de dependencia, según corresponda. No marcar completa una asociación que solo tenga diseño.

## 08-auditoria — Auditoría integral y cierre local

Auditá integralmente el módulo de Lugares y sus integraciones locales. Leé el diseño, informes por etapa, TODO y diff completo. Corregí únicamente defectos demostrados dentro de este módulo y sus integraciones necesarias.

1. Inventariar qué etapas existen realmente, qué quedó condicionado al módulo de contactos y qué no se implementó. No completar la etapa de funcionarios por disponer solo de una propuesta.
2. Verificar jerarquía multinivel/ramas, IDs estables, movimiento seguro, ausencia de ciclos incluso con dos solicitudes concurrentes, activación efectiva por ancestros y preservación de referencias. No ampliar la definición de tipo o permisos al corregir.
3. Repetir matriz general/admin solo/unidad/sin sesión y llamadas directas en consulta, selección, mutación y fotos. Administración no obtiene gestión por analogía; la selección de lugares no concede acceso a convocatorias de otras unidades o contactos internos.
4. Verificar nuevas convocatorias/bloques/series, individuales y legadas con texto libre, personalización por bloque, alcance común y separación entre lugar y unidad. No vincular automáticamente registros antiguos.
5. Verificar origen/versión, null/vacío intencional, logística y fotos propias/superiores, cambios concurrentes y revisión explícita. Cambios en Lugares no alteran snapshots, convocatorias históricas, responsables, títulos o estados ya guardados.
6. Verificar fotos: cargas simuladas fuera de locks, revalidación, timeout incierto, rollback, reintento y protección de originales compartidos por lugares/convocatorias incluso inactivos. Confirmar que todos los contadores/protectores de limpieza incluyen las nuevas referencias.
7. Revisar PDP, logística, resumen y vista del 70: información efectiva autorizada, ausencia de datos internos en respuestas públicas, snapshots de contactos si la etapa existe y comportamiento previo conservado.
8. CUA con consumidores reales desktop/celular: tablas/listas compactas, filtros, formularios largos, teclado, foco, errores múltiples, secciones reveladas, archivos, pending, doble clic, cierre/descarte, reintento, éxito y regreso contextual/Atrás. Mantener lectores hablados, dispositivos físicos y otros motores como pendientes separados si no se probaron.
9. Ejecutar unitarias, contratos, autorización e integración afectada en PostgreSQL desechable; probar migraciones desde cero, evolución compatible y segunda ejecución. Confirmar preservación de datos ficticios previos, auditoría y ausencia de efectos implícitos en migración/inicio/compilación.
10. Ejecutar tipos, lint/formato y compilación aislada con los runtimes fijados, sin proveedores ni datos reales. No debilitar pruebas o snapshots para ocultar consumidores o errores. No declarar cobertura global por la suite del módulo.
11. Mantener la migración histórica PAUSADA: no ejecutar su revisor/importador, usar su lote, reinterpretar su unidad literal ni modificar su documentación para declararla resuelta por Lugares.
12. Retirar fixtures de ejecución, revisar que no hay datos personales/credenciales/artefactos privados en el diff y documentar dependencias operativas para una eventual publicación, sin ejecutarla.

Entregar docs/modulo-lugares/auditoria-final.md con funciones implementadas, matriz de evidencia, defectos corregidos, comportamientos conservados, migraciones preparadas, permisos nuevos de aplicación, dependencias de contactos, límites visuales/infraestructura y próximos pasos. Actualizar README/TODO completando únicamente lo implementado y verificado. No publicar ni preparar una aplicación al destino real sin nueva instrucción.
