# Gestión y edición histórica — implementación local

## Disponible

Coordinación general puede abrir **Gestionar** en las convocatorias, salidas e inscripciones migradas de las vistas habituales:

- Editar datos de convocatoria, contacto, organización, actividad, requisitos y logística.
- Editar salida: título, Lugares múltiples, unidad, periodo, cupo, modalidad, visibilidad y logística. Los desconocidos siguen vacíos; no existen valores técnicos predeterminados.
- Editar inscripción: fechas, transporte, observaciones, recepción documentada e interés de 70. Confirmar, pasar a espera, rechazar, cancelar, recuperar una cancelada mediante Confirmar y asignar/retirar 70, cumpliendo las precondiciones vigentes.
- Abrir la gestión interna de una salida en borrador (sin publicarla en el catálogo), completar o cancelar una salida; la cancelación gestiona sus inscripciones activas conocidas en la misma transacción, sin adivinar estados desconocidos.
- Editar datos de una inscripción de **reserva**, sin crearle una salida, cupo, espera o asignación de 70.

Las acciones de cupo requieren estado de gestión de salida/inscripción, cupo disponible, persona vinculada, unidad válida/membresía y póliza verificada cuando corresponde. Los datos faltantes se explican en un error concreto; no bloquean las correcciones independientes de texto. Un estado desconocido solo se inicia mediante una selección explícita. Los estados conocidos cambian mediante las acciones de gestión, no un select libre. Cambiar fechas de participación usa la validación compartida, revisión explícita y transición de confirmada a revisión; no se revalidan ni reescriben los periodos conciliados que no cambiaron.

## Conservación del lote

`0015_historical_management` agrega dos tablas de gestión y eventos; **no modifica ni rellena tablas del lote**. El primer guardado crea la gestión de ese registro, con revisión de origen, versión, motivo, usuario, antes/después e identificador de intento. Las relaciones, referencias, identificaciones, responsables originales e identidades de la reserva no se pueden reemplazar mediante el formulario. Borrar un dato conocido requiere confirmación explícita.

El Archivo histórico sigue consultando **originales**. Las vistas habituales y Trayectoria consultan el original más sus cambios de gestión y los identifican como tales. El detalle conserva una sección de originales y un historial de gestión. Si una nueva versión del lote contradice la base de una edición, se bloquea el guardado para revisión; no se rebasan cambios automáticamente.

La cola usa recepción documentada cuando existe. Si se inicia explícitamente una espera sin recepción histórica, registra **la entrada actual en la cola de gestión**, sin completar la recepción original. Las esperas antiguas sin recepción/entrada conocida requieren «Registrar en cola de gestión» antes de promoción automática. La promoción es FIFO, con comprobaciones de póliza/cupo; una promoción imposible revierte toda la operación. Pasar a espera no vuelve a promover inmediatamente a la misma persona.

La autorización `history.manage` es exclusivamente General, revalidada en DB dentro de la operación. No cambia permisos reales de usuarios o proveedores. El selector de Lugares tiene contexto histórico propio autorizado por registro, sin convertir el literal de unidad conciliado para poder editar lugares. Mantiene el selector compartido, sus versiones, límites y destinos.

## Pruebas ejecutadas

- Node **26.13.1**, PostgreSQL **18.7**, `scripts/local-env.zsh` activado.
- **11 unitarias afectadas**: desconocidos, borrado explícito, errores múltiples, fechas/recepción, límites, permisos, lectura y navegación.
- **35 controles SQL de gestión**: actualización de una base ficticia poblada en 0014 a 0015 conservando hashes de tablas originales; guardado real, reintento deduplicado, versiones concurrentes, permisos efectivos, reserva, póliza/cupo, confirmación/espera/cancelación/70, FIFO, auditoría atómica y selección de lugares. Tablas originales, personas, pólizas, lugares, operaciones y comunicaciones cotejadas sin cambios.
- **43 controles SQL de lectura** de regresión, con versiones, ámbitos, relaciones y resúmenes.
- **CUA real local**, consumidores y Server Action reales: edición de salida, errores simultáneos de Fin/Cupo, foco en Fin y conservación del título, corrección, guardado confirmado y versión 1; original intacto. Celular **390×844**: menú inferior de reserva solo con Editar, nota guardada en versión 1, sin salida asociada ni desbordamiento. Captura de salida en **1440×900**. Evidencia ficticia en `tests/historical-management-visual/`.
- SQL posterior a CUA: **2 gestiones / 2 eventos**, 99 documentos principales y 4 reservados ficticios, cero altas en requests/outings/registrations/outing_reports, cero outbox y asistencia. El único override de la salida fue el título; cupo, estado, modalidad y visibilidad siguieron desconocidos.
- Tipos, lint, formato, 18 fronteras server-only y nueve controles CI locales aprobados. Las páginas y acciones recorridas compilaron con Next **16.4.5 webpack**. No se ejecutó una compilación completa ni suites ajenas al cambio.

Repetición acotada:

```sh
source scripts/local-env.zsh
node --test --import ./tests/unit/register.mjs tests/unit/historical-management.test.mjs tests/unit/historical-reading.test.mjs
npm run test:historical:management
```

Los fixtures y clústeres se retiraron. No se accedió a producción, importaron datos reales, publicaron cambios o activaron workflows. La línea base original de referencia es 135 convocatorias, 142 salidas, 531 inscripciones, 139 informes, 2132 revisiones y reserva 398/898, sin asistencia o fotos nuevas.

## Límites y publicación posterior

Es **gestión histórica versionada**, con decisiones y persistencia reales, separada de Actividad actual. No crea nuevas salidas operativas para la reserva ni copia el lote a las tablas de actividad actual. No envía correos, genera enlaces privados/recordatorios, publica en el catálogo público ni acredita asistencia. Los informes/revisiones originales permanecen de consulta; no se implementaron altas nuevas de participantes desde este historial.

Para publicar posteriormente se necesita autorización para respaldo y aplicación de **0015 antes del despliegue del código**, porque los lectores nuevos usan las tablas de gestión. No se repite la importación, no hay backfill ni cargas de datos. Deben comprobarse los privilegios del rol de aplicación para las tablas nuevas; no se cambiaron privilegios reales.

Pendientes independientes: matriz CUA exhaustiva de cada acción, estado pendiente/demoras y conflictos visuales; lectores hablados, dispositivos físicos, otros motores, zoom/forced-colors, CI remota y retención/infraestructura. Las decisiones de gestión están comprobadas por SQL; CUA no recorrió cada una. Los ajustes posteriores de mensajes para estados desconocidos y el contexto histórico de selección se verificaron con tipos/SQL, sin repetir toda la sesión CUA.

## Publicación autorizada

El 28 de diciembre de 2026 se creó un respaldo privado de 6.504.151 bytes, con SHA-256 y estructura comprobados mediante pg_restore --list; no se ejecutó una restauración de prueba en esta publicación. Se utilizó el cliente PostgreSQL 19.0 con SSL contra el servidor 18.7. Se aplicó únicamente 0015 y se verificaron privilegios. Las huellas de 67 tablas originales permanecen iguales: principal 3079, reserva 1296, gestión/eventos vacíos. No se importaron datos ni se crearon operaciones o mensajes. [Recibo agregado](publicacion-gestion-historica.json). Vercel confirmó el despliegue de `3488750`. CUA en producción verificó conteos, versión 0, menú Gestionar, apertura de Editar salida, desconocidos vacíos y cierre sin guardar. No se ejecutaron guardados reales. Durante el cambio de versión se usó recarga y enlace directo para completar la navegación; no se certifica aquí toda la matriz de navegación.
