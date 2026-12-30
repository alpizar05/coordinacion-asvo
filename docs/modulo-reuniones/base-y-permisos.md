# Reuniones: modelo, persistencia y autorización local — etapa 2

29/12/2026. D1–D7 confirmadas por el usuario; retención institucional pendiente. Implementación únicamente local, sin interfaz, acciones públicas, proveedores, publicación ni datos reales. Se preservaron cambios locales ajenos. El [diseño](diseno.md) separa ahora su inventario histórico de esta implementación posterior.

## Alcance implementado

- [0027_meetings.sql](../../migrations/0027_meetings.sql): tres tablas aditivas, sin backfill. Reunión con unidad/fecha/modalidad/estado, catálogo o lugar libre, snapshot, enlace virtual privado opcional y textos; participantes únicos por reunión/persona y asistencia pendiente/presente/ausente; auditoría estructurada. FKs restrictivas preservan referencias. No se modifica una migración anterior.
- [meeting-validation.ts](../../lib/meeting-validation.ts), [meeting-types.ts](../../lib/meeting-types.ts): comandos runtime de creación/actualización; errores independientes, fechas reales, UUID normalizado como referencia, modalidad/lugar compatibles, enlace HTTPS sin credenciales, límites y estados explícitos. No admite horas ni campos desconocidos. Las nuevas personas se agregan pendientes, sin póliza o elegibilidad de salidas.
- [meeting-management.ts](../../lib/meeting-management.ts): creación y actualización con autorización SQL vigente, unidad existente, voluntariado existente, catálogo/versiones, transacción y auditoría atómica. Intención durable actor+UUID y huella del comando normalizado; repetición idéntica devuelve id autorizado, payload distinto es conflicto. Actualizaciones con versión obsoleta se rechazan; no hay reenvío automático.
- [meeting-store.ts](../../lib/meeting-store.ts), [meeting-queries.ts](../../lib/meeting-queries.ts): lectura/detail, listado mínimo por unidad con filtros/página, búsqueda autorizada de personas (solo id/nombre) e historial. Módulos de acceso exclusivos del servidor; sin singleton de base propio ni IO al importarlos.
- [authorization.ts](../../lib/authorization.ts): políticas meetings.* con denegación por defecto. General gestiona todas; unidad solo sus recursos; cambio de unidad exclusivo de general. Administración no gestiona ni consulta detalle, acuerdos o enlaces. meetings.trajectory reserva la política general/admin para la futura proyección mínima; no crea todavía una consulta o interfaz de Trayectoria.
- [place-queries.ts](../../lib/place-queries.ts): contexto mínimo meeting/meeting-create para selectPlaces. Separado de authorizePlaceSelection de convocatorias: no concede acceso a fotografías, logística o fichas de Lugares. Se mantiene el contrato anterior y sus permisos. El cliente futuro deberá invocar este contexto desde una acción de reuniones autenticada, no inventar un outing.

En esta etapa 2 no se implementaron rutas, Server Actions de reuniones ni formularios (su incorporación posterior está en [etapa 3](gestion-coordinacion.md)): las funciones reciben una conexión y principal autenticado para reutilizarlas en etapa 3. Las políticas de servidor de cada mutación releen grants; los grants recibidos del llamador no se consideran autoridad. No hay acceso desde enlaces privados del 70.

## Reglas y transacciones

Creación solo programada, todas las personas pendientes. En actualización se puede preparar asistencia sin acreditar todavía. Las bases de las transiciones confirmadas están implementadas en el servicio: realizada admite pendientes pero exige al menos una persona y fecha no futura según reloj SQL de Costa Rica; correcciones de realizada/cancelada y cancelaciones requieren motivo; no hay reapertura. Cancelar conserva la evidencia. Quitar una persona con evidencia requiere corregirla antes a pendiente, con auditoría; agregar alguien nuevo no permite marcarlo presente en el mismo paso.

La interfaz de asistencia y la confirmación de impacto de cancelaciones siguen en etapa 4. Ninguna operación actual modifica asistencia oficial de salidas ni contadores de Trayectoria. No se implementó la proyección de acreditación: deberá filtrar realizada+presente y deduplicar por reunión/persona en etapa 5.

Orden de mutación: grants vigentes con bloqueo compartido → bloqueo compartido del catálogo de Lugares → fila de reunión → comprobación de versión y recursos. Lugar nuevo se verifica contra versión completa de cadena y elegibilidad. Mantener un lugar ya vinculado sin refrescarlo conserva snapshot incluso si después se desactiva; no permite volver a seleccionarlo como nuevo. Cambios del catálogo no reescriben reuniones anteriores. No hay IO externo durante locks.

Intención de creación serializada con advisory lock por actor/intención, además de UNIQUE durable; restricciones y optimistic locking operan en PostgreSQL. Guardado comprende reunión, participantes, versión, historial y audit global en una transacción. Fallo de auditoría revierte todos. Normalizar las filas de participantes a arreglos ordinarios evita falsas diferencias por metadatos del resultado del driver; guardar datos idénticos devuelve unchanged sin nueva escritura.

Historial conserva estados, referencias y cambios; objetivo/acuerdos/enlace virtual se registran como presencia+huella, sin copiar su contenido a auditoría. Los valores actuales permanecen en la reunión autorizada. Esto no ofrece recuperación del texto anterior de acuerdos ni sustituye una política de retención; definirla antes de datos reales. No hay eliminación física, archivado automático, correo ni notificaciones.

## Evidencia ejecutada

Runtimes: Node 26.13.1, npm 11.7.0, PostgreSQL 18.7; Next 16.4.5/webpack. Todas las escrituras se realizaron mediante el ejecutor de pruebas protegido, con bases `asvo_integration_test_*` dentro de un clúster temporal 127.0.0.1, versión y data_directory comprobados. Entorno de subprocesos saneado, sin credenciales heredadas; red externa bloqueada. Los clústeres, bases y carpetas temporales se retiraron.

| Comprobación | Resultado |
| --- | --- |
| Unitarias aisladas | 246 correctas; incluye cuatro pruebas nuevas de reuniones y regresión de autorización, sin base/red. |
| Cobertura explícita | meeting-validation.ts: líneas 100%, ramas 74,14%, funciones 88,89%. Medición V8/unitaria del módulo, no cobertura global ni de servicios SQL. Incluido en tests/unit/modules.mjs; quedan ramas no ejercitadas. |
| Integración meetings | 54 controles. Upgrade desde 0026 poblada con fichas/póliza/Lugares, huellas de todas las tablas públicas anteriores excepto registro técnico de migraciones idénticas tras 0027; segunda ejecución vacía. |
| Datos y permisos | Sin sesión/admin/otra unidad denegados, grants falsificados ignorados, revocación revalidada, filtro no amplía alcance, selector de personas de otra unidad sin exponer ficha/contactos, Lugares mínimo sin habilitar su ficha. |
| Versiones y concurrencia | Dos creaciones con misma intención producen un ID; payload diferente rechazado. Dos ediciones de una versión producen una actualización y un conflicto. Actualización idéntica devuelve unchanged. |
| Integridad y recuperación | PK rechaza participante duplicado; validación rechaza persona inexistente; snapshot conservado tras cambio/desactivación ficticia del lugar; nueva selección inactiva rechazada; transiciones/correcciones/cancelación verificadas. Fallos de auditoría revierten creación/actualización/participantes/historial; reintento posterior válido. |
| Efectos | Huellas de personas, pólizas y demás tablas previas conservadas tras operaciones; audit cambia por las operaciones y grants/Lugares cambian solo por los fixtures explícitos. Sin escrituras en salidas, inscripciones, informes, cola ni enlaces; cero llamadas externas. |
| Regresiones SQL | Lugares: 51 controles. Autorización: acciones/handlers reales y permisos previos. Migraciones: base vacía, adopción compatible/incompatible, estado/plan, checksums, fallo intermedio y ejecutores simultáneos. |
| Tipos/lint/formato/contratos | Correctos. Auditorías de fronteras ampliadas a los tres servicios nuevos: 25 módulos server-only, 21 servicios; sin dependencia hacia app ni ciclos nuevos. Sin nuevas acciones HTTP. |
| Build aislado | Producción Next y comprobaciones HTTP/cabeceras/Auth.js/cron correctas, rechazo de importación server-only; sin base de aplicación ni proveedores. |

El primer ensayo de integración detectó la sintaxis de propiedad de parámetro no admitida por el strip-only de Node; se sustituyó por declaración explícita sin cambiar runtime. Otro ensayo ajustó la carpeta de upgrade para incluir el manifiesto baseline exigido. La prueba nueva de unchanged detectó y corrigió la normalización del driver antes del resultado final correcto. Ninguna prueba se debilitó ni se retiró para lograrlo.

## Comandos reproducibles

Desde la raíz del repositorio, activar entorno local:

```sh
source scripts/local-env.zsh
npm run check
npm run lint
npm run format:check
npm run test:unit
npm run test:unit:coverage
npm run test:contracts
node tests/registry-import/run-local.mjs meetings places authorization schema-migrations
npm run test:security:build
```

[tests/integration/manifest.mjs](../../tests/integration/manifest.mjs) registra meetings con ownsDatabase para ensayar upgrade; el mismo grupo se integra en el ejecutor existente de CI local. No se cambió ni activó ningún workflow remoto. El ejecutor crea y retira bases desechables; no ejecutar el script SQL contra una base persistente. Código de prueba: [test-meetings.mjs](../../scripts/test-meetings.mjs), [unitarias](../../tests/unit/meeting-validation.test.mjs). Logs privados locales en `.local-postgres/reviews/meetings-*.log`; evidencia válida por comandos/resultados anteriores, no por una promesa de CI remoto.

## Pendientes y compatibilidad operativa

- Etapa 3: menú/rutas/acciones autenticadas, Formularios y selectores reales, errores/foco/contexto y UX desktop/celular. No hay CUA en esta etapa: no existe interfaz de reuniones todavía.
- Etapa 4: integrar los comandos de asistencia/transiciones en formularios con revisión/confirmación y probar consumidores reales.
- Etapa 5: proyección mínima por persona en Trayectoria; filtro realizada+presente, recuento separado, privacidad de Administración y regreso contextual. No hay métricas de reuniones actuales.
- Etapa 6: cierre integral local, incluidos permisos en entrypoints reales y matriz de navegador; no se completa con estas pruebas de servicios.
- Retención institucional pendiente. Sin limpieza/eliminación ni datos reales antes de resolverla.
- 0027 no aplicada a bases persistentes ni publicada. Un despliegue futuro requiere autorización y procedimiento de respaldo/migración habitual. No hay rollback automático destructivo: por ser tablas nuevas sin backfill, mantener código compatible y conservar evidencia; no prometer que borrar tablas es recuperación segura después de escribir datos.

No se ensayaron lectores hablados, dispositivos físicos, otros motores o infraestructura. Los servicios nuevos carecen de consumidores de producto, por lo que build/contratos no prueban su interfaz ni todos los permisos de futuras Server Actions. No se atribuye acreditación de asistencia a la mera persistencia de participantes.
