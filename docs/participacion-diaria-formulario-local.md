# Etapa 3: formulario diario local del 70

**Actualización posterior:** la [etapa 4 local](conciliacion-diaria-local.md) habilitó finalización diaria, evidencia y formularios de resolución. Los bloqueos y pendientes funcionales descritos abajo corresponden a la etapa anterior; los límites visuales no ejecutados siguen vigentes.

## Alcance implementado

El consumidor real `/resumen-salida/[token]/informe` usa modo diario para informes nuevos y borradores daily_v1. Los summary_v1 anteriores siguen con selección global y su finalización vigente. No se convierte ningún informe existente. El diario recarga filas guardadas con fechas individuales, persona, participación, horas enteras y observación. Campos y tarjetas reutilizan FormField/Group, SectionWorkspace y feedback, sin nueva paleta ni cambios del portal público.

Nueva acción submitDailyReport: exige intención borrador, valida token, presupuesto de abuso, JSON y tamaño; delega al servicio transaccional diario que revalida enlace/roster/versión. Éxito y destino solo con ReportSubmissionResult confirmado. Rechazo conserva el formulario. Sin llamadas a Graph o correo. Datos diarios no se almacenan en navegador.

Cada fila permite persona, fecha, las tres participaciones, horas 0–24 y explicación sobre 12. No se precargan participación ni horas. Se conservan datos incompatibles al cambiar participación/fechas para que puedan corregirse sin borrado silencioso. Resumen revela sección y enfoca campo diario. Pending bloquea los campos/acciones y conserva busy/finally. Carga grupal explícita desde una fila: muestra cantidad/fecha en confirmación y agrega solo personas autorizadas sin reemplazar filas existentes. Son tarjetas que se adaptan al ancho disponible; no se introduce tabla horizontal.

## Límite deliberado de activación

Finalizar diario continúa deshabilitado visualmente y rechazado en servidor/SQL hasta integrar evidencia y conciliación diaria (etapa 4). Mensaje visible lo explica y permite guardar borrador. No se habilita finalización solo porque D1–D5 estén confirmadas: los lectores actuales no deben interpretar Sin registrar como ausencia. La política D4 queda para activar junto a esa integración; no se presenta como finalización diaria ya funcional.

Los informes summary_v1 finalizados siguen bloqueados y muestran el resumen anterior; no se inventa desglose. No existen aún informes diarios finalizados admisibles. No hay cambios de asistencia oficial, Trayectoria, historia o estados de salida.

## Verificación y pendientes

TypeScript y lint correctos. Integración local desechable PostgreSQL 18.7: daily-report, functional-actions y volunteer-participation, con persistencia de borrador, rollback, roster/versiones, concurrencia y regresiones. Se amplió functional-actions para comprobar rechazo de finalización diaria y JSON malformado sin invalidación, escrituras ni correo. La integración de persistencia y el callback UI no se presentan como pruebas de interacción del navegador.

No se ejecutó CUA de desktop/celular en esta etapa. Quedan pendientes teclado/foco real, ARIA computada, carga grupal, recuperación/reintento y doble clic con demora en el consumidor real; también regreso contextual, lector hablado y dispositivos físicos. No se completa la matriz visual ni toda la etapa 3. No hubo fixtures visuales; las bases de integración se eliminan por el runner.

Solo código y documentación local. Sin publicación ni acceso a bases reales. Compilación Next aislada y controles HTTP/Auth.js/cron/server-only correctos, sin proveedores ni base de aplicación; copia temporal retirada. El primer intento HTTP fue bloqueado por el sandbox y se repitió fuera de él con éxito. No implica despliegue.

Seguimiento posterior: la [auditoría final local de etapa 6](auditoria-final-participacion-diaria.md) registra las correcciones y verificaciones nuevas del conjunto; las evidencias anteriores conservan su fecha y alcance, sin publicación.
