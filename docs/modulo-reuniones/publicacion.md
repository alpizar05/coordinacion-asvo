# Publicación autorizada del módulo de reuniones

29/12/2026. El usuario autorizó publicar el módulo y aplicar **0027 con respaldo previo**, conservando los datos existentes y manteniendo pendiente la retención institucional. Esta autorización es posterior a las etapas locales y no aprueba una política de retención ni habilita borrados.

## Base y respaldo verificados

- Destino de la aplicación comprobado en solo lectura: PostgreSQL **18.7**, TLS del cliente con certificado/hostname verificados y únicamente `0027_meetings` pendiente. Checksums y secuencia anteriores válidos.
- Respaldo completo custom de **6 612 626 bytes**, SHA-256 `7ebd82a3d8eb2b3d93f6852b176216d0c61fae7a0c63a0f6ed36e2de32e4e9b0`, permisos privados y catálogo legible. Cliente pg_dump 19.0, verify-full y channel binding requerido; no se cambió el runtime del proyecto.
- Restauración de prueba en PostgreSQL **18.7 local desechable**, socket Unix privado sin puerto de red. **77 tablas** con conteos/huellas coincidentes. Se omitieron propietario/ACL solo en el ensayo; el dump conserva los metadatos originales. Clúster retirado.
- `0027_meetings` aplicada mediante ejecutor numerado con checksum `ef0bdc16a7b338fd297aa455875f0f4d44640dc5785ebfd5e3c7428c370b8c5c`, bloqueo y transacción. Plan posterior sin pendientes.
- Las **77 tablas anteriores permanecen idénticas** por conteos y huellas. Las tablas nuevas `meetings`, `meeting_participants` y `meeting_changes` están vacías. Sin importaciones, backfills, reuniones ficticias en producción, correo ni cambios de permisos.

Dump y recibos privados fuera del repositorio: `../outputs/respaldos-privados-reuniones/2026-12-29-publicacion/`. No subirlos a GitHub. El rollback de código no revierte esquema ni datos; no ejecutar una restauración en producción sin autorización nueva.

## Código y verificación

Alcance exclusivo del módulo de reuniones y sus dependencias compartidas necesarias, pruebas y documentación. Se excluyen entornos, respaldos, .codex, preparación histórica y modificaciones ajenas del informe del 70. Los cambios locales ajenos se conservan sin publicar.

[Auditoría final local](auditoria-final.md): 254 unitarias con cobertura acotada, 137 controles SQL del módulo y regresiones, contratos, tipos, lint/formato y compilación aislada. CUA desktop/celular y SQL ficticio separados. Los controles previos no se presentan como pruebas de escritura en producción. Revisión de secretos de archivos seleccionados sin hallazgos; escaneo heurístico, no garantía universal.

El commit funcional `ca4904f290555e763c7af101e9ef12605bf9825d` se subió a `main` y Vercel confirmó **success** en [el despliegue del módulo](https://vercel.com/asvo-coordinacion/coordinacion-asvo/4kMH95MzTrCnLQRv348eCKjdYKUy). El build del contenido exacto seleccionado también pasó en una copia aislada; se retiró después. No se activaron workflows ni se cambió configuración de proveedores.

Verificación remota sin guardados: portada y `/api/auth/providers` responden 200; `/coordinacion/reuniones` devuelve 404 sin autorización. La sesión institucional existente se renovó mediante Microsoft y permitió consultar el menú Reuniones, el listado de **0 reuniones** y abrir/cerrar el formulario sin completarlo ni enviarlo. La presentación móvil a 390×844 no mostró desbordamiento. SQL posterior confirmó **0 reuniones, 0 participantes y 0 cambios**. No se crearon datos reales para probar asistencia, estados o Trayectoria: esas operaciones mantienen su evidencia local. [Recibo agregado](publicacion.json).

## Pendientes que se conservan

**Retención institucional pendiente**: plazos, acceso y excepciones para acuerdos, URLs, auditoría y respaldos. Sin eliminación automática ni física. La publicación autorizada no convierte esa definición en aprobada.

Matriz visual ampliada, lectores hablados, dispositivos físicos, otros motores, zoom/forced-colors, CI remota e infraestructura continúan en sus tareas independientes. No se crean reuniones reales para fabricar evidencia del despliegue.
