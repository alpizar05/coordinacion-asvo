# Salidas de diciembre sin informe: acceso operativo

31/12/2026. El cotejo autorizado del adjunto identificó 36 solicitudes: 32 ya tenían documento en el archivo, ocho coincidían con inscripciones operativas y cuatro no estaban registradas. Dieciocho solicitudes completadas estaban solo en la reserva documental, sin salida ni informe: se habilitaron como cinco salidas operativas. La inscripción de Prusia del 14/12 ya tiene informe histórico y no se convirtió.

El usuario eligió expresamente **mantener las nuevas salidas confirmadas para usar la edición habitual**, en lugar de ampliar la edición de salidas completadas. Los estados originales completada permanecen intactos en el archivo; cada inscripción operativa conserva `historical_participation=completada`. Trayectoria suma ese reconocimiento una sola vez a las participaciones históricas restantes y no inventa evidencia diaria, horas o informes.

| Salida | Fechas | Inscripciones/cupo | Unidad |
| --- | --- | --- | --- |
| Corcovado · San Pedrillo | 07–13/12/2026 | 2 | Voluntariado General |
| Finca Cerro Rayo · Turrubares | 10–12/12/2026 | 9 | BRIF |
| Irazú · Sector Prusia | 11–13/12/2026 | 1 | Voluntariado General |
| Oficinas ASVO | 16/12/2026 | 2 | Voluntariado General |
| Cahuita | 19–21/12/2026 | 4 | Voluntariado General |

El cupo sigue el criterio previamente autorizado de personas inscritas. Cerro Rayo mantiene fechas individuales diferentes mediante modalidad flexible; las demás tienen periodos coincidentes. Todas quedan privadas, sin responsables 70 elegidos automáticamente, sin enlaces nuevos, correo o informes inventados. Coordinación puede editar, designar el 70 entre las inscripciones confirmadas y utilizar el flujo habitual del informe pendiente.

## Cambio de visibilidad

La lista de convocatorias filtraba implícitamente `abierta`, ocultando confirmadas/completadas. Ahora su estado inicial y Restablecer usan **Todos**; se conservan filtros explícitos de URL, permisos por unidad, orden y contexto. Las siete salidas regularizadas previamente no se recrearon. Para evitar un filtro antiguo puede entrarse con `/coordinacion/convocatorias?vista=actual&salidaEstado=`.

La regularización existente admite ahora estado original completada únicamente cuando está declarado en cada fuente del plan y coincide con el archivo. Conserva su rechazo de canceladas, identidad exacta, fuentes/versiones, permisos reales, intención y transacción. El contrato anterior de fuentes confirmadas no cambia. No se ejecutaron migraciones ni el importador histórico masivo.

## Respaldo y ejecución

Respaldo custom privado de **6 623 107 bytes**, SHA-256 `bb6ff58f809d8f3e02eed35994d15dfd754bd0c9a7ca5cffbdd252ad3379f4a0`, permisos privados y catálogo legible; sin nuevo ensayo de restauración en esta intervención. Plan/fuentes/recibo/dump fuera de Git, en `.local-postgres/reviews/december-report-access/`.

La ejecución única confirmó cinco salidas y 18 vínculos. **73 tablas protegidas** conservaron conteos/huellas, incluidos originales del archivo, personas, pólizas, permisos, lugares, informes y correo. Cambios esperados: solicitudes, salidas, inscripciones, auditoría, proyecciones de destinos y ledger de regularización. Las fuentes originales no se actualizaron y no se reenviaron notificaciones. Clave de plan `regularizacion-diciembre-completadas-sin-informe-2026`; reintentos recuperan el recibo sin repetir altas.

## Verificaciones y límites

- PostgreSQL 18.7 desechable: 13 controles nuevos para originales completados, concurrencia/reintento, reconocimiento, Trayectoria sin duplicados y ausencia de informes/asistencia/correo; 18 controles previos de regularización sin regresiones. Clústeres retirados.
- Node 26.13.1: tipos, lint, seis unitarias de participación y build protegido sin DB/proveedores reales correctos.
- La verificación SQL productiva es posterior al commit de datos; no equivale a prueba de guardado por UI. Las comprobaciones de navegación en producción se realizan sin guardar ni enviar recordatorios.
- Sin ampliación de edición de completadas, permisos, asignación automática de 70, correos o horas históricas.

## Pendientes reales del adjunto

Fuera de esta corrección de diciembre: dos solicitudes confirmadas nuevas de Junquillal para 01–05/01/2027, todavía sin alta; una de Junquillal 27–30/12 y otra de Corcovado 04–09/01 sin estado. No se inventaron estados ni se asociaron por similitud. Sus datos privados permanecen en la comparación local. La designación del 70 y la presentación efectiva de los cinco informes siguen a cargo de Coordinación.

Funcionarios/contactos siguen en pausa. Esta intervención acotada atiende las salidas solicitadas, sin reanudar una importación masiva ni alterar las decisiones históricas restantes. La retención institucional y los controles de accesibilidad ampliados permanecen independientes.
