# Etapa 7 — dependencia de funcionarios y contactos

## Resultado y alcance

Revisión local del séptimo prompt, posterior a la etapa 6 de fotografías. **La asociación no se implementa todavía: falta el módulo maestro de funcionarios/contactos.** Se aplica la rama condicional expresamente prevista en [el prompt](../../outputs/prompts-modulo-lugares/07-funcionarios-condicional.txt). Este documento es un contrato propuesto, no una funcionalidad ni una migración ejecutada.

No se modificaron código funcional, permisos, esquema, datos, formularios ni proveedores. No se crearon botones, tablas sin destino o un padrón paralelo dentro de Lugares. No hizo falta iniciar PostgreSQL, cargar fixtures o ejecutar CUA: no hay consumidor de esta asociación que verificar. La migración histórica permanece **PAUSADA**; no se leyó su lote ni se ejecutaron sus comandos. Los cambios locales de etapas anteriores se preservan.

## Evidencia actual y distinciones

| Revisión estática | Evidencia | Conclusión |
| --- | --- | --- |
| Seguimiento | [TODO](../../TODO.md), tarea «Crear un módulo de funcionarios y contactos» | Continúa pendiente; no es una ficha existente. |
| Esquema versionado | [0001](../../migrations/0001_initial.sql) y migraciones hasta [0009](../../migrations/0009_place_photos.sql) | No hay entidad maestra de contactos ni relación íntegra con Lugares. `volunteers` corresponde a personas voluntarias, no al padrón solicitado. |
| Solicitudes | `requests.contact` en 0001; [creación](../../lib/outing-creation.ts) y [serie](../../lib/outing-series.ts) | Texto del contacto solicitante. No es un identificador de funcionario ni prueba de consentimiento. |
| Informes | `outing_reports.host` en 0001; [servicio](../../lib/outing-report.ts), [validación](../../lib/outing-report-validation.ts), [vista](../../app/outing-report-view.tsx) | Texto de la persona funcionaria o responsable de aquella actividad. Debe conservarse, sin resolución automática por nombre. |
| Autorización | [Matriz](../../lib/authorization.ts) | Hay permisos de Lugares/fotos, pero no políticas del módulo maestro ni `places.contacts.manage` activa. No añadir permisos sin implementación. |
| Consumidores | Archivos/rutas de `app`, servicios de `lib` y migraciones, búsqueda por contacto/funcionario/contact/official | No se encontró CRUD maestro con IDs, versiones y políticas reutilizables. Los teléfonos de voluntariado y contactos de emergencia no sustituyen esa dependencia. |
| Diseño aprobado para estas etapas | [Diseño, secciones 3.4, 7.3 y D05](diseno.md) | Exige reutilizar una entidad real y separar gestión de asociación de edición maestra. |

La evidencia es **inspección estática del árbol local**, no consulta de una base remota ni prueba de persistencia. No se utiliza el historial de migración de personas, herramientas externas de contactos o archivos de datos reales como catálogo implícito.

## Contrato propuesto para retomar

### Dependencia maestra

El módulo futuro debe ofrecer identidad estable propia, versión, nombre, institución/cargo cuando se conozcan, canales de contacto estructurados, estado y procedencia/verificación. Los valores desconocidos siguen desconocidos. No usar nombre, correo o teléfono como clave ni fusionar por similitud. Ser funcionario, voluntario y contacto de emergencia son conceptos distintos: no reutilizar UUID de voluntariado por conveniencia.

Antes de asociar debe existir un servicio de búsqueda/lectura mínima autorizado y una matriz aprobada de gestión de la ficha. Este prompt no decide quién administrará el padrón maestro. Tampoco autoriza importar contactos, consultar Graph o enviar mensajes.

### Asociación muchos a muchos

Propuesta conceptual `place_contacts`, pendiente de adaptar al contrato maestro real:

| Campo | Semántica |
| --- | --- |
| ID estable, place_id, contact_id | FKs restrictivas a ambas entidades reales; nunca referencias libres sin integridad. |
| Función e institución de la asignación | Contexto de ese vínculo, separado del cargo o institución actual de la ficha maestra. Opcionales si se desconocen. |
| Principal/alternativo | Clasificación explícita de la asociación; no implica seleccionar responsable de una salida. La unicidad de principal debe decidirse por función antes de imponer una restricción. |
| Vigencia conocida, estado y versión | Fechas reales opcionales, intervalo coherente y desactivación sin borrado. Fecha desconocida no equivale a vigencia confirmada. |
| Fuente y verificación | Referencia de procedencia, condición de verificación y actor/momento cuando realmente existan. No inventar fecha ni aprobación. |
| Alcance de difusión | Datos permitidos y audiencia autorizada; por defecto interno. No inferir difusión por dominio institucional. |

Evitar duplicar el mismo vínculo al reintentar. La clave de unicidad deberá respetar si una persona cumple varias funciones o periodos en un lugar; no fijar una unicidad que borre esa historia sin revisar el dominio. Auditar alta, cambios y desactivación con valores anteriores/nuevos, actor y versión, en la misma transacción. No borrado automático ni cascadas destructivas.

### Permisos y privacidad

- **Coordinación general:** gestionar asociaciones de Lugares, mediante futura política específica y comprobación de servidor. No recibe por eso permiso de editar la ficha maestra.
- **Administración sola:** no obtiene gestión de asociaciones por analogía. Los permisos maestros se deciden por separado.
- **Coordinación por unidad:** solo consulta mínima contextual y selección para una salida que ya puede gestionar, si se aprueba ese alcance; no catálogo completo ni otras unidades.
- **70/participantes:** únicamente datos operativos mínimos aprobados de su salida y con acceso vigente.
- **Público:** ningún contacto nuevo por defecto. Cualquier publicación exige campos/audiencia y autorización explícitos.

No filtrar contactos internos a PDP, JSON, imágenes, caché, HTML oculto, logs o almacenamiento de navegación. El contexto de regreso conserva metadatos mínimos, nunca nombres/teléfonos/fichas o respuestas. La jerarquía geográfica no concede permisos.

### Lugar superior, salida y snapshots

Mostrar contactos propios y de superiores con su origen, función, estado y verificación. No asociar, heredar ni publicar automáticamente. La persona gestora elige explícitamente quién atenderá cada salida y qué datos se compartirán; principal en catálogo no implica responsable de salida ni 70.

La copia aprobada conservará ID/versiones de contacto, asociación y cadena de lugar, datos mínimos permitidos, procedencia y actor/momento. Snapshot interno y proyección por audiencia serán contratos distintos: no enviar el snapshot completo a la PDP. Cambios posteriores del teléfono, funcionario, institución, asociación o jerarquía no reescriben salidas/informes previos. La actualización será explícita, con diferencias y alcance; respetará individuales, series y personalizaciones existentes, sin inventar otro mecanismo de herencia.

Conservar `requests.contact` y `outing_reports.host` anteriores. No autoasociar por nombre ni convertir contacto solicitante en responsable anfitrión. Asociar no envía invitaciones, correos, verificaciones o recordatorios.

### Operaciones, concurrencia y UX

Reutilizar acciones pequeñas, servicios por funcionalidad, FormResult/checkedFormResult y componentes compartidos. Errores independientes por campo; acceso, persistencia y conflictos de versiones generales. Formularios conservan selección/datos al fallar; foco de error tiene prioridad sobre desplazamiento. Pending bloquea doble invocación y cierre según el patrón vigente; éxito solo con resultado confirmado.

Revalidar permisos del recurso, ficha maestra, vínculo, vigencia conocida y versiones de la cadena al guardar. Elegir y documentar un orden de locks compatible con Lugares y el módulo maestro antes de implementar; no suponer que el bloqueo del catálogo protege contactos externos a él. Mantener auditoría atómica y deduplicación local; no prometer idempotencia global por deshabilitar un botón.

## Criterios de aceptación futuros — todos pendientes

1. Módulo maestro implementado y verificado, con IDs/versiones, políticas y DTO mínimo reutilizables; decisión de gestión institucional documentada.
2. Migración numerada aditiva local con FKs, estados y restricciones compatibles; base vacía/evolución/repetición preservan datos ficticios anteriores. No backfill por similitud.
3. Varias personas por lugar, varios lugares por persona, funciones y alternativas; reintento no duplica vínculo; fechas inválidas y estados desconocidos tratados explícitamente.
4. General puede asociar; Admin sola, otra unidad, sin sesión y acceso directo se deniegan donde corresponda. Gestión maestra y asociación comprobadas independientemente.
5. Contactos de superiores visibles solo en consulta autorizada, origen claro, elección explícita; cadena inactiva, asociación desactivada y permiso revocado requieren revisión, no sustitución silenciosa.
6. Conflictos concurrentes mantienen formulario y obligan a revisar; auditoría y modificación son atómicas. Snapshots previos permanecen tras editar/desactivar la fuente.
7. PDP y endpoints privados verifican proyección por audiencia; enlaces privados ficticios vencidos/revocados deniegan datos; ninguna comunicación implícita.
8. CUA con consumidores reales desktop/celular: errores múltiples, foco/resumen, teclado, pending/doble clic, cierre, reintento, contexto. Persistencia local se registra aparte de respuestas simuladas; lectores hablados/dispositivos/otros motores siguen separados.

## Seguimiento y siguiente paso

Se documentó la dependencia; **no se completó la asociación ni el módulo maestro**. No corresponden pruebas funcionales, build o CUA por un cambio exclusivamente documental; solo comprobación local de referencias y diff. La etapa 8 puede auditar lo implementado en 1–6 y declarar esta dependencia, sin fabricar consumidores ni resolverla dentro de la auditoría.

Para implementar la asociación se necesita una etapa propia previa de diseño/modelo/permisos del módulo maestro y su verificación local. Decisiones del usuario: administración de fichas maestras, canales y audiencias compartibles, significado/unicidad de principal por función y tratamiento institucional de retención. No aplicar retención o eliminación hasta aprobar la política. Una instrucción posterior de implementación será independiente de la migración histórica pausada.
