# Persistencia diaria: etapa local parcial

**Actualización posterior:** la [etapa 4 local](conciliacion-diaria-local.md) habilitó finalización diaria, evidencia y formularios de resolución. Los bloqueos y pendientes funcionales descritos abajo corresponden a la etapa anterior; los límites visuales no ejecutados siguen vigentes.

D1–D5 del [diseño](participacion-diaria-informe-70-diseno.md) están confirmadas; la ampliación y evidencia posterior se registran al final. Se implementa únicamente preparación de borradores diarios, sin interfaz, Server Action nueva ni cambios en evidencia oficial o Trayectoria.

## Implementación

Migración 0021: formato summary_v1/daily_v1, tabla hija por informe/persona/fecha con inscripción de origen, claves compuestas de salida/persona, horas integer nullable y controles de combinaciones. No hay backfill diario. El formato anterior sigue siendo el predeterminado para consumidores existentes; no puede convertirse implícitamente. Daily_v1 permanece restringido a borrador también en PostgreSQL.

saveDailyOutingReportDraft reutiliza el servicio del informe: autorización del enlace, asignación de 70, salida/enlace bloqueados, versión, roster confirmado, validación y auditoría transaccional. Reemplaza declaraciones en la misma transacción. Sin endpoint/UI diario. Los informes finalizados anteriores permanecen bloqueados. No se crea una segunda fuente JSON diaria.

Fechas limitadas al periodo real del informe y al periodo individual registrado, sin recortar este último al periodo general de la salida: conserva excepciones individuales previamente autorizadas. No autoriza nuevas fechas ni modifica inscripciones. Validación runtime sin coerción, decimales ni redondeos; máximo de filas y capacidad integer son límites técnicos, no jornadas institucionales. No participó/Sin registrar exigen horas null. Participó permite provisionalmente cero/null en borrador, sin fijar su admisibilidad final ni convertirlo en horas oficiales.

## Verificación ejecutada

Node 26.13.1 y PostgreSQL 18.7, clúster local desechable comprobado por runner. Grupos daily-report, functional-actions y volunteer-participation correctos: entradas malformadas/decimales/negativos, fecha inválida, duplicados, dos guardados simultáneos con un solo éxito, versión obsoleta, rollback, cero evidencia de asistencia desde borrador, bloqueo SQL de finalización diaria; regresión de acciones anteriores y conciliación concordante/contraria. TypeScript y lint correctos. Dos intentos iniciales fallaron por fixtures incompletos (flexible e identificación); se corrigieron sin cambiar reglas de producción. Clúster y bases temporales retirados.

## Límites y siguientes controles

No se ejecutó todavía un ensayo específico de upgrade con huellas de una base anterior poblada, fallo de auditoría diario, restricciones SQL directas exhaustivas o pruebas visuales. La migración se ejercitó sobre bases desechables preparadas por el runner, no sobre producción. Estas verificaciones y una revalidación final de equivalencia siguen pendientes: no declarar toda la etapa completada.

Antes de habilitar finalización: aprobar D1–D5 y reglas de cobertura/conciliación, ampliar evidencia diaria y consumidores en conjunto. No se calculan horas oficiales, no se distribuyen días históricos ni se modifica asistencia existente. Sin publicación, proveedores o datos reales.

## Ampliación tras confirmación D1–D5

Políticas confirmadas en el diseño: no nueva validación de actividades; 0–24 horas enteras, observación obligatoria por encima de 12; cero permitido con Participó. Se guarda observación por declaración, longitud máxima 4000. Constraints SQL y validación runtime coinciden. La migración 0021 todavía inédita en producción se actualizó localmente; no se modifica una migración ya aplicada a una base real.

Pruebas adicionales ejecutadas con Node 26.13.1/PostgreSQL 18.7: reconstrucción del esquema previo dentro de una base desechable, inserción de informe finalizado anterior, aplicación de 0021 y cotejo exacto de su JSON sin la nueva etiqueta y de inscripciones; formato summary_v1 y cero filas diarias imputadas. Fallo inyectado en auditoría revierte informe/detalle; SQL directo rechaza horas negativas, mayores de 24, más de 12 sin explicación y cambio de identidad/fecha. Límites runtime 0/12/24, observación de 13 y rechazo de 25. Se repitieron daily-report, functional-actions y volunteer-participation correctamente; tipos y lint ejecutados. Los clústeres se retiraron. Los pendientes de ensayo poblado y fallo de auditoría descritos arriba quedan atendidos por esta evidencia nueva.

El ensayo no equivale a un respaldo/restauración productivo ni a cobertura exhaustiva de toda mutación SQL concurrente. Sin pruebas visuales al no existir interfaz diaria. Finalización diaria, cobertura completa D4 y acreditación D5 siguen sin activarse: requieren integrar lectores/conciliación en las siguientes etapas, preservando los contadores actuales. No se cambió la validación existente de labores generales del informe.

Seguimiento posterior: la [auditoría final local de etapa 6](auditoria-final-participacion-diaria.md) registra las correcciones y verificaciones nuevas del conjunto; las evidencias anteriores conservan su fecha y alcance, sin publicación.
