# Enlace vigente del 70 y WhatsApp

Implementación local del 31/12/2026. Sin publicación, migración de producción, correo ni consultas a proveedores. Sustituye únicamente la semántica anterior de reemplazo implícito documentada en `contratos-enlaces-70.md`; mantiene sus contratos, autorización y revocación por salida.

## Comportamiento

- Al abrir Herramientas → Resumen para el 70, el servidor consulta los enlaces vigentes de las personas confirmadas y asignadas como 70. Presenta nombre, enlace recuperable y vencimiento, con abrir, copiar y compartir por WhatsApp.
- El selector de generación incluye únicamente los 70 sin enlace vigente. Cada persona puede tener su enlace; no se oculta la generación para otros responsables que aún no lo tengan.
- El servidor vuelve a comprobar recurso, unidad, estado y asignación bajo el bloqueo existente de salida. Si otra pestaña o un reintento ya generó el enlace, devuelve el mismo sin sustituirlo, auditar una generación adicional ni prolongar la vigencia.
- El mensaje de WhatsApp contiene saludo, nombre del 70, título y fechas de la salida, propósito del enlace, borrador/finalización y aviso de uso privado. El botón abre WhatsApp con el mensaje preparado; la persona decide destinatario y envío. No se envía automáticamente ni se incluye la lista de participantes o datos médicos.
- Revocar conserva su alcance anterior: todos los enlaces de resumen de esa salida. Un error conserva el enlace visible. Después de una revocación confirmada se habilita nuevamente la generación.

## Almacenamiento y compatibilidad

La migración aditiva `0028_recoverable_brief_links.sql` agrega `token_encrypted` nullable. No modifica filas antiguas, genera enlaces, envía mensajes ni cambia fechas o estados. El acceso privado sigue verificando digest, asignación, vigencia y revocación como antes.

Los nuevos enlaces manuales guardan el token mediante AES-256-GCM, IV aleatorio y clave derivada de AUTH_SECRET con separación de dominio. Módulo exclusivo del servidor; sin token en localStorage/sessionStorage ni logs. La configuración demo fija solo se admite mediante la validación demo local existente. No se requiere otro secreto de proveedor.

Para enlaces anteriores se intenta recuperar la URL ya existente de un recordatorio, validando origen, ruta y correspondencia con el digest. Si solo existe una huella no reversible, se informa que el enlace sigue vigente pero no es recuperable; **no se reemplaza automáticamente**. Es necesario conservar el enlace original o revocar explícitamente antes de generar otro. Lo mismo aplica si cambia AUTH_SECRET o el cifrado queda ilegible; la rotación no invalida el acceso por digest ni permite inventar el token.

Para publicación posterior: respaldo y aplicación autorizada de 0028 **antes** del código que consulta la columna. No se ejecutaron esas operaciones en producción. No retomar migración histórica ni funcionarios/contactos.

## Evidencia local ejecutada

Node 26.13.1 y PostgreSQL 18.7 mediante `source scripts/local-env.zsh`.

- `npm run check`, `npm run lint`, `npm run test:contracts`: correctos.
- `node tests/registry-import/run-local.mjs brief-contracts`: correcto. SQL real local desechable, autenticación/transporte simulados y red externa prohibida. Comprueba permisos, asignación retirada, recuperación cifrada, cifrado alterado rechazado, enlace anterior irrecuperable, recuperación de recordatorio antiguo, mismo token en reintentos y concurrencia, expiración, rollback de generación/revocación, revocación y ausencia de correo/red adicionales.
- `node tests/registry-import/run-local.mjs schema-migrations`: correcto. Base vacía, adopción, segunda ejecución, checksums, fallo intermedio y concurrencia del ejecutor. Solo clústeres locales temporales.
- `npm run test:security:build`: compilación de producción aislada y controles HTTP/server-only correctos, sin proveedores ni base de aplicación.
- CUA en Chrome, consumidor real de Resumen con fixtures locales y persistencia SQL real: generación → enlace visible → recarga conserva exactamente el enlace → generación ausente → WhatsApp contiene título, fechas y aviso. Estado pendiente con selector/botón deshabilitados observado. Caso digest-only anterior: aviso y revocación disponibles, sin generación. No se abrió WhatsApp ni se envió nada.
- Celular simulado 390×844: enlace/acciones legibles, WhatsApp verde, ancho del documento 390 (sin desbordamiento horizontal). Restaurado viewport al terminar. Vista desktop comprobada con tamaño habitual del navegador; no se hizo matriz nueva de teclado/lectores hablados, dispositivos físicos ni otros motores.

El fixture visual reutiliza `tests/participation-visual/fixture.mjs` con `scenario=real`, sin alterar sus archivos. Los clústeres y copia temporal de ejecución fueron retirados. Una primera ejecución de PostgreSQL fue bloqueada por el sandbox y se repitió con permiso; un grupo de prueba inexistente (`report-reminders`) se corrigió ejecutando los grupos existentes pertinentes. Ninguno se presenta como prueba aprobada.

## Publicación autorizada y migración 0028

El 31/12/2026 se autorizó publicar y aplicar únicamente 0028, con respaldo y sin correo. Migración confirmada a las 17:40 UTC mediante el ejecutor numerado, con destino de producción verificado y sin otras migraciones pendientes.

- Respaldo privado custom PostgreSQL: 6.634.487 bytes; SHA256 `11985c6e17deb8c6adb4889165a8ed62b4a86c142b16bafee512539e77c0b3c5`. Índice del respaldo legible mediante pg_restore. No se ejecutó una nueva restauración de prueba.
- Las huellas de las 80 tablas originales de datos permanecen iguales, ignorando solo la nueva columna nullable al comparar enlaces. El registro técnico de migraciones incorpora 0028.
- Tres enlaces existentes conservados íntegramente; ninguno no revocado y sin vencer al momento de la consulta. Cero tokens rellenados, cero enlaces nuevos, sin correo ni importación.
- Columna comprobada: text, nullable, sin default. El código se publica después de aplicar el esquema; no se invocaron módulos de envío, Graph ni generadores de enlaces durante mantenimiento.
- Las comprobaciones locales anteriores siguen vigentes: no hubo cambios funcionales desde ellas. La comprobación posterior al despliegue será de solo lectura; no se generarán enlaces para fabricar un caso vigente.

La implementación deja de ser exclusivamente local por esta autorización. Los límites de enlaces antiguos irreversibles, lectores hablados y dispositivos físicos permanecen explícitos.
