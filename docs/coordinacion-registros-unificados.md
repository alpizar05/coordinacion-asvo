# Registros conciliados en los listados habituales

Implementación local posterior a la publicación de 0028. Sin publicación, escrituras reales ni importación. Sustituye la separación visual entre «Actividad actual» e «Historia conciliada» de `historia-en-vistas-habituales.md`, conservando el archivo y la gestión versionada ya existente.

## Resultado

Coordinación general ve en los listados habituales:

- **Convocatorias:** salidas operativas y conciliadas en la misma tabla, con búsqueda, orden y filtros existentes; acceso a convocatorias madre y series existentes. Una convocatoria con una sola salida no se convierte en serie.
- **Solicitudes:** inscripciones operativas y conciliadas con persona y salida vinculadas. Se conserva Gestionar operativo y la gestión versionada conciliada, según el registro. Por defecto Todos; filtros explícitos conservados.
- **Informes:** operativos y conciliados en un listado con acceso al informe y a su responsable/salida. Un estado histórico desconocido no se convierte en borrador o finalizado.
- **Archivo histórico:** originales y antecedentes documentales, incluidos los casos que requieren completar relaciones. No se elimina ningún documento. En el detalle de gestión la procedencia queda en una sección desplegable y enlaza al original.

No se crean requests/outings para adaptar campos obligatorios, no se asignan cupos, modalidades, estados, fechas o personas por similitud. La integración es de las vistas y acceso a la gestión existente, no una materialización nueva en las tablas operativas ni habilitación de comunicaciones sobre documentos incompletos.

## Criterio verificable de integración

Se usan exclusivamente relaciones persistidas de la revisión actual, sus correcciones de gestión y asociaciones explícitas posteriores:

| Registro | Relación necesaria |
| --- | --- |
| Convocatoria madre | Al menos una salida documentada |
| Salida | Convocatoria madre documentada |
| Inscripción | Persona vinculada y salida documental o asociación explícita posterior |
| Informe | Salida, persona y responsable mediante una inscripción perteneciente a esa salida |

Campos descriptivos/operativos desconocidos no excluyen por sí solos un registro con relaciones suficientes. Una falta de relación o conflicto con una nueva versión permanece pendiente, con conteo visible y acceso al archivo. Las revisiones auxiliares son antecedentes, no nuevas actividades. No se crean salidas para inscripciones de reserva sin asociación explícita.

La capacidad de consultar el lote íntegro sigue siendo de Coordinación general. El servidor recarga sus grants desde PostgreSQL; un layout, rol enviado por el cliente o literal de unidad no autoriza acceso. Los listados y atribuciones de Coordinación por unidad y Administración conservan su implementación anterior.

## Identidad y métricas

- `asvo_history.operational_links` es la autoridad para sustituir en el listado una inscripción conciliada por su inscripción operativa. Se muestra la operativa una sola vez; el original permanece consultable.
- No se deduplica por nombre, ubicación, fechas o estados parecidos.
- No se cambia `historicalTrajectory`, evidencia de asistencia, horas ni métricas oficiales. La unión de listados no suma otra participación ni declara asistencia nueva.
- Permisos, transacciones, auditoría, cupos, espera, informes y notificaciones conservan los casos de uso anteriores. No hay Server Actions nuevas.

## Verificación ejecutada

Node 26.13.1 y PostgreSQL 18.7 mediante `scripts/local-env.zsh`. Solo fixtures ficticios y clústeres desechables.

- Cuatro unitarias aisladas: relaciones, desconocidos, vínculos operativos/conflictos y filtros combinados/rango invertido.
- `coordination-records`: 18 controles SQL reales de integración; familias, permisos recargados, originales accesibles, casos incompletos, fuente operativa canónica, Trayectoria y huellas de todas las tablas iguales tras consultar.
- Regresión `historical-reading`: 43 controles. Regresión `historical-completed-regularization`: 13 controles, incluido cómputo único de reconocimiento histórico tras vincular.
- Tipos, lint, contratos y build de seguridad/producción aislado correctos.
- CUA local con consumidores reales: menú → listados unificados de salidas, solicitudes e informes; apertura de gestión de salida/inscripción, acciones existentes, original desplegable y regreso a Solicitudes. Sin guardar. Informes móvil 390×844: dos filas ficticias, tabla 324 px, documento 390 px, sin desbordamiento. Viewport restaurado.
- Se corrigió el ancla de navegación de la salida conciliada: `archivo-SHA`, compatible con el contrato existente, en lugar de `salida-SHA`. El regreso desde Solicitudes sí fue comprobado visualmente; queda pendiente repetir el regreso móvil desde Salidas: la prueba encontró filtros abiertos y no llegó a ese detalle. No se presenta como verificado.
- Los ensayos iniciales detectaron campos obligatorios faltantes en el fixture y una consulta de prueba que usaba originales en vez de la proyección de gestión; se corrigió el fixture/consulta sin debilitar restricciones ni pruebas.

Repetición mínima:

```sh
source scripts/local-env.zsh
node --test --import ./tests/unit/register.mjs tests/unit/coordination-records.test.mjs
node tests/registry-import/run-local.mjs coordination-records historical-reading historical-completed-regularization
```

La CUA reutilizó `tests/historical-reading-visual/fixture.mjs`; no usa datos reales. La integración no acredita una auditoría visual exhaustiva, lectores hablados, dispositivos físicos u otros motores. Tampoco hay verificación remota de esta nueva vista o afirmación de conteos actuales de producción: los conteos de la línea base documentan el lote, no una consulta nueva del destino. CI remota, retención e infraestructura permanecen independientes. Los filtros heredados por ámbito/relación se conservan y están cubiertos por unitarias/SQL, incluida su procedencia cuando se muestra la inscripción operativa canónica. La matriz visual exhaustiva permanece independiente.

## Publicación autorizada

Se autorizó publicar esta integración conservando originales, sin repetir importación ni duplicar participaciones o estadísticas. La publicación selecciona únicamente sus lectores, vistas, pruebas y documentación. No incluye los preparadores históricos experimentales ni cambios locales de otras tareas. No hay migraciones ni ejecutores de escritura en esta entrega. Los resultados locales anteriores conservan su alcance; el despliegue se comprobará en solo lectura, sin guardar fichas o informes.
