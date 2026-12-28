# Siete salidas reales para once inscripciones confirmadas

## Decisión y alcance

Coordinación confirmó que las once inscripciones documentales corresponden a salidas reales nuevas sin informe en el lote. Autorizó agruparlas y crearlas, usar el número de inscritos como cupo y asignar Isla San José a Control y Protección/COVIRENA. Cahuita está completada y su informe sigue pendiente. No se convierte el resto de la reserva, ni las canceladas, ni las cuatro jornadas de Xinia.

| Salida                   | Fechas                | Cupo | Unidad                        | Estado inicial                |
| ------------------------ | --------------------- | ---- | ----------------------------- | ----------------------------- |
| Cahuita                  | 26–27/12/2026         | 2    | Control y Protección/COVIRENA | Completada; informe pendiente |
| Corcovado · San Pedrillo | 27/12/2026–03/01/2027 | 2    | Voluntariado General          | Confirmada                    |
| Bahía Junquillal         | 20–27/12/2026         | 1    | Voluntariado General          | Confirmada                    |
| Guanacaste · Pocosol     | 27/12/2026–03/01/2027 | 2    | Control y Protección/COVIRENA | Confirmada                    |
| Isla San José            | 28/12/2026–03/01/2027 | 2    | Control y Protección/COVIRENA | Confirmada                    |
| Volcán Tenorio           | 22–27/12/2026         | 1    | Voluntariado General          | Confirmada                    |
| La Cangreja              | 30/12/2026–02/01/2027 | 1    | Voluntariado General          | Confirmada                    |

Se usan fechas fijas porque los periodos documentados coinciden exactamente dentro de cada grupo; es configuración de la creación actual, no reconstrucción de una modalidad histórica. Las fichas de convocatoria operativa se crean bajo ASVO para estas siete salidas individuales, sin atribuir organización/contactos históricos no documentados. No se publican en el catálogo público. Junquillal y Tenorio conservan confirmada: haber terminado el periodo no se toma como confirmación de ejecución.

## Persistencia y conservación

La migración aditiva **0016** añade `asvo_history.operational_runs` y `operational_links`, sin cargas automáticas. El servicio `lib/historical-regularization.ts` revalida Coordinación general, fuentes/revisiones/versiones, identidad exacta, fechas, estado original Confirmada, catálogo y lugares. Cada creación y vínculo queda auditado en una única transacción. La clave del plan y los UUID estables evitan repetir la creación; un plan distinto con la misma clave se rechaza.

Las once inscripciones operativas conservan confirmación, recepción y detalles documentados; no se inventan validación de póliza, validación administrativa, 70, informes o asistencia. Esta regularización conserva una confirmación existente: no sustituye las validaciones de futuras altas o cambios de fechas. No cambia personas, pólizas, permisos ni unidades personales. No invoca Graph, correo, enlaces privados o cola.

El archivo original sigue inmutable. En las vistas habituales se ofrece el acceso a la salida operativa vinculada y se bloquea la edición de la copia histórica. Trayectoria excluye esos once documentos de su sección histórica porque la participación ya aparece en la sección operativa, evitando doble conteo. El balance documental del lote se conserva. Los vínculos persisten aparte de `details`, por lo que una edición normal no pierde la procedencia.

## Verificación local

Node 26.13.1 y PostgreSQL 18.7 mediante `scripts/local-env.zsh`:

- **18 controles SQL ficticios**: creación, autorización real en DB, confirmación de plan, límites/cupo, origen obsoleto, rollback después de un grupo ya insertado, primera creación simultánea, reintento, fuente intacta, ausencia de correo/informe inventado, no duplicación de Trayectoria y bloqueo de gestión de la copia vinculada.
- **43 controles SQL** de lectura histórica y **35 de gestión** sin regresiones. El test de upgrade ahora distingue las dos tablas aditivas vacías de las originales, cuya integridad sigue verificando.
- Tipos, lint y fronteras server-only. Sin instalación de dependencias ni pruebas amplias ajenas al cambio.
- Clústeres ficticios retirados. Los archivos del lote no se modificaron.

Repetición: `source scripts/local-env.zsh`; `node tests/registry-import/run-local.mjs historical-regularization historical-reading historical-management`.

## Ejecución y pendientes

El cotejo de solo lectura contra producción encontró exactamente las once referencias esperadas con persona vinculada. La aplicación productiva quedó confirmada el 28/12/2026. Se creó respaldo privado de 6.511.860 bytes, con SHA-256 y estructura comprobados mediante pg_restore --list (sin prueba de restauración en esta ejecución), y se aplicó únicamente 0016 antes del despliegue. Vercel confirmó `48ad6d7`. Se crearon siete salidas y once inscripciones operativas vinculadas: no se repitió la creación. [Recibo agregado y evidencia](ejecucion-regularizacion-once-confirmadas.json). No se repite la importación.

Cahuita queda pendiente de informe y de designación expresa de responsable; no se asigna uno por interés declarado. La matriz visual completa, lectores hablados y dispositivos físicos no están certificados por esta prueba SQL. Las 327 participaciones originalmente completadas se atienden en la [etapa independiente de presentación y conteo](participaciones-historicas-completadas.md).

### Comprobación posterior

SQL de solo lectura confirmó 7 salidas, 11 vínculos, estados/cupos previstos y cero informes nuevos. Se conservaron las huellas de **63 tablas protegidas**, incluidas todas las tablas originales del lote, personas, pólizas, lugares, permisos y cola. Las seis tablas operativas que debían cambiar son requests, outings, registrations, audit y las dos proyecciones de destinos derivadas por triggers; esas proyecciones contienen los destinos de las nuevas fichas. No se presentan como alteración del archivo. El control del ejecutor se corrigió para distinguir esas proyecciones esperadas de las tablas protegidas; después del commit solo se ejecutó verificación, no otra creación.

El balance archivístico permanece en 3079 documentos principales y 1296 de reserva. Los 11 originales siguen en la reserva documental como fuentes vinculadas, sin doble conteo de participaciones en Trayectoria. La reserva restante, las canceladas y Xinia no se modificaron.

CUA de producción verificó la lista **7 de 7** con Estado → Todos, Cahuita completada con 2/2 inscripciones, el enlace del documento original a la salida y Cahuita en Informes pendientes con responsable 70 por definir. El filtro inicial de abiertas sigue funcionando como antes y no muestra las confirmadas/completadas: para ver las siete se usa `/coordinacion/convocatorias?salidaEstado=`. Junquillal y Tenorio también aparecen en seguimiento de informes por fecha finalizada, sin que el sistema haya cambiado automáticamente su estado confirmada.

### Limitación del responsable del informe

La regla vigente `assign70Transition` solo permite asignar 70 en salidas abiertas o confirmadas. Por tanto Cahuita aparece correctamente completada y pendiente de informe, pero designar ahora su responsable desde las acciones actuales requiere un ajuste específico del flujo de informes de salidas completadas. No se reabrió Cahuita ni se cambió esa regla como parte de la creación. Es un pendiente real, separado de la creación/vinculación ya verificada.

**Actualización posterior:** el [ajuste de asignación del 70 en salidas completadas](asignacion-70-salidas-completadas.md) resolvió el bloqueo técnico anterior y fue publicado/verificado. Cahuita no fue reabierta ni se seleccionó una persona real. La designación efectiva y presentación del informe permanecen pendientes de Coordinación.
