# Auditoría integral y cierre local: participación diaria y horas enteras

## Resultado y alcance

Etapas 1–5 auditadas y cierre técnico local de etapa 6. D1–D5 confirmadas: sin nuevas exclusiones por actividad, horas enteras 0–24, observación sobre 12, cero distinto de desconocido, cobertura explícita para finalizar y validación concordante automática con conciliación de discrepancias. Sin publicar, subir a GitHub, datos reales, proveedores o cambios de infraestructura.

La evidencia nueva comprende revisión de código/diff, pruebas aisladas, integración con PostgreSQL 18.7 desechable y CUA sobre consumidores reales con servicios externos bloqueados. No se confunde con comprobaciones de producción, certificación de accesibilidad ni toda la matriz de dispositivos. Se conservaron los cambios locales ajenos al alcance.

## Inventario y equivalencia

| Frontera | Resultado auditado | Evidencia |
| --- | --- | --- |
| Informes anteriores | summary_v1 conserva selección global, bloqueo final y snapshots; no se crean filas diarias a partir de sus intervalos. | Upgrade poblado daily-report, volunteer-participation, functional-actions y schema-migrations. |
| Borrador diario | Incompleto permitido, fechas/enteros/coherencia de campos presentes validados; sin asistencia ni horas oficiales. | SQL daily-report y CUA de borrador real, recarga y datos precargados. |
| Finalización diaria | Cobertura de persona/día, al menos una presencia, horas obligatorias si Participó, confirmación, roster/versión y enlace vigentes. Informe+declaraciones+auditoría atómicos; bloqueo posterior. | daily-conciliation, workflow-transitions y finalización real CUA en móvil. |
| Conciliación | Motivo, permiso por unidad, versiones independientes, snapshot y auditoría. Horas solo con participación positiva y duración respaldada; no suma entre informes. | Resoluciones concurrentes/reintentos, fuentes concordantes/contrarias y CUA real de etapa 4, conservada como evidencia previa. |
| Asistencia mixta | Resolución global no genera días/horas. Datos diarios positivos/negativos de días distintos no son contradicción global. Snapshot anterior permanece intacto; nueva evidencia contraria reabre revisión. | Caso mixto agregado a daily-conciliation; regresión de asistencia anterior. |
| Trayectoria | Salidas, días-persona, días únicos y horas parciales separados; deduplicación, categorías y posibles superposiciones sin inferencias históricas. | Unitarias y SQL de etapa 5 vigentes; CUA/SQL de métricas de etapa 5, sin repetirlo como evidencia nueva. |
| Acceso | Enlace inválido/vencido/revocado, asignación retirada, ausencia de sesión/rol/unidad y versiones obsoletas rechazados en servidor. | daily-conciliation, authorization y functional-actions. |
| Efectos | No se completa automáticamente salida ni se cambia cupo/espera/FIFO; informes no generan correo. Sin Graph ni cargas. | workflow-transitions, functional-actions, comprobación SQL tras CUA y build protegido. |
| Historia conciliada | Sin días/horas inventados, originales sin cambios y contadores históricos separados de evidencia operativa. | historical-completion: 20 controles; pruebas de métricas e upgrade. |

## Defectos encontrados y corregidos

1. **Índice de error desplazado:** la validación final recorría filas ya filtradas, por lo que una fila malformada podía trasladar un error a otra persona/fecha. Las comprobaciones finales ahora se hacen en el índice de entrada original; unitaria con fila null seguida de horas desconocidas.
2. **Calendario extremo:** se incrementaba fecha después del último día, incluso 9999-12-31. Se termina antes de avanzar; probados ese límite y 29 de febrero real. La cobertura usa conjunto por persona/fecha, evitando búsqueda lineal repetida. Fechas individuales desconocidas se señalan, no se omiten silenciosamente al finalizar.
3. **Error de asistencia anterior en formulario diario:** se reproducía la clave participants sin control diario asociado, duplicando Registros diarios. validateReport distingue formato de manera compatible; el control antiguo sigue obligatorio para summary_v1, y daily_v1 utiliza su grupo real. Corregido en cliente y servidor; unitaria y repetición CUA verifican ausencia de error huérfano.
4. **Dirty en cambios programáticos:** altas/carga grupal de filas podían no emitir change en SectionWorkspace. Nuevo externalDirty opcional, usado solo en el informe diario; consumidores anteriores conservan false por defecto. Se agregaron dependencias horas→observación y participación→horas, para actualizar errores relacionados sin borrar otros. CUA observó que bajar 13 a 5 elimina la observación requerida.
5. **Fila extra sin retiro:** un registro agregado por equivocación podía impedir finalizar sin poder quitarlo. Se agregó retiro explícito de la última fila preparada con CoordinationModal, preservando otros datos/errores y regresando el foco a Agregar persona y día. No elimina de la base hasta guardar. Verificado en móvil sin persistencia.
6. **Inventario de contratos incompleto:** faltaban las nuevas acciones diarias y la acción histórica ya existente. Se clasificaron según políticas verificadas; ninguna autorización efectiva cambió. Contratos registran 86 acciones/handlers en 28 archivos.
7. **Runner con archivo inexistente:** daily-report-drafts apuntaba a un script que nunca existió y no tenía consumidores documentados. Se retiró esa entrada rota; no se quitó una prueba real. daily-report cubre persistencia/upgrade y daily-conciliation el flujo final.
8. **Ensayo de migración desactualizado:** construía una versión “anterior” con migraciones posteriores a las que intentaba aplicar, generando una secuencia inválida. El ensayo 0010→0014 delimita ambos conjuntos; la adopción inicial→última exige todos los identificadores cargados y comprueba explícitamente categoría null y cero declaraciones imputadas, además de la igualdad de los valores previos. No se cambió el ejecutor para aceptar secuencias inválidas ni checksums alterados.

No se eliminaron snapshots, se relajaron permisos o se sustituyeron reglas de negocio por dobles para pasar pruebas. La actualización de expectativas de esquema compara columnas originales y verifica por separado que los campos nuevos no inventan datos.

## Comprobaciones ejecutadas y resultados

Entorno activado con scripts/local-env.zsh: Node 26.13.1, npm 11.7.0 y PostgreSQL 18.7. Los runners comprueban destino/versión antes de crear bases y limpian las temporales. No se instalaron dependencias ni se cargaron archivos dotenv productivos.

- **233 unitarias correctas**, cinco nuevas de validación diaria además de las métricas existentes. Sin DB/red/credenciales. No representa cobertura global de la plataforma.
- **Contratos correctos:** fronteras server-only/funcionales, inventario de autorización, diagnóstico Auth.js y destinatarios .test con dobles.
- **Integración local:** daily-conciliation, daily-report, functional-actions, volunteer-participation, workflow-transitions, authorization, schema-migrations y historical-completion. Las dos ejecuciones iniciales de schema-migrations fallaron por los defectos del ensayo descritos arriba; la repetición corrigió sus aserciones sin debilitar validaciones del ejecutor.
- Daily-conciliation se amplió con tokens revocados/vencidos, asignación retirada, rol/unidad insuficientes y coexistencia de resoluciones globales con nuevos informes diarios. Guardados simultáneos, rollback de auditoría, reintento y bloqueo final comprobados sobre SQL real local.
- Tipos, lint y formato configurado correctos. Build Next protegido y controles HTTP/Auth.js/cron/server-only correctos; copia temporal retirada, sin base de aplicación/proveedores. No es un despliegue.
- Las pruebas no requieren archivos de informe: el formulario del 70 no incluye cargas; conservación de archivos se considera no aplicable a este flujo, sin certificar otros formularios.

Comando reproducible de integración: `source scripts/local-env.zsh`; `node tests/registry-import/run-local.mjs daily-conciliation daily-report functional-actions volunteer-participation workflow-transitions authorization schema-migrations historical-completion`.

## Evidencia CUA nueva frente a histórica

**Nueva, consumidor real del 70:** se abrió enlace ficticio del fixture, se intentó finalizar incompleto y el resumen reveló las secciones/campos. Se completó una jornada observada para dos personas; 13 horas exigió observación y corregir a 5 recuperó el estado correspondiente. La carga grupal conservó dos filas sin reemplazar otras. Una confirmación nativa provocó una interrupción temporal de CUA; al recuperar el tab se observaron ambas filas. No se declara de ese incidente una prueba de lector hablado o dispositivo físico.

El transporte simulado antes de persistir devolvió, en intentos separados: saved sin destino, error general con múltiples mensajes por campo y rechazo inesperado. El formulario conservó datos; no navegó ni mostró éxito. El doble clic con demora mantuvo controles deshabilitados. El cuarto intento guardó un borrador real, que se recargó con dos filas. Luego se cambió el fixture a transporte real y se retomó ese borrador a **390×844**, navegando mediante selector de sección; finalizó con doble clic y quedó en vista de solo lectura tras recargar.

Después de corregir el error participants, un informe nuevo del fixture reprodujo validación final sin el error huérfano. Quitar la última fila abrió confirmación del portal, conservó otros campos y devolvió foco a Agregar persona y día. El documento midió 390 px; se repuso viewport. Esta prueba no guardó el segundo informe.

**SQL posterior a CUA:** exactamente un informe finalizado daily_v1, dos declaraciones de 5 horas, un evento de borrador, un evento de finalización y cero mensajes/outbox demo. El segundo informe de correcciones permaneció sin guardar. [Evidencia agregada](../tests/participation-visual/daily-closure-verification.json). No se guardaron tokens reales o contactos en la evidencia.

La simulación de errores fue **anterior al commit**; no se afirma ausencia absoluta de efectos si una respuesta se pierde después de un commit ni idempotencia universal. La concurrencia/reintento comprobados son los casos explícitos de SQL y doble clic.

**Histórica todavía aplicable:** [conciliación de etapa 4](conciliacion-diaria-local.md), con dos resoluciones reales ficticias desktop/celular; [Trayectoria de etapa 5](trayectoria-metricas-diarias-local.md), con métricas parciales y regreso contextual. No se presentan como recorridos CUA repetidos en esta auditoría.

## Límites y pendientes independientes

- CUA nueva es representativa, no toda la matriz: faltan combinaciones de teclado/Escape, pérdida de respuesta tras commit, otro rol/unidad por UI, todos los rangos y navegaciones. El aislamiento/permisos sí se comprobó en integración, sin equipararlo a UI de cada rol.
- Lectores de pantalla hablados, móviles físicos, Safari/Firefox/otros motores, zoom/forced-colors y matriz ampliada permanecen pendientes.
- Aprobar duraciones superpuestas entre salidas sigue fuera del alcance: se detectan y excluyen del consolidado; no se suman por coincidencia de fecha ni se recortan.
- No se implementaron reportes generales, certificados ni nuevas métricas para cursos/colaboración.
- CI remota, infraestructura, retención y publicación requieren sus seguimientos/autorizaciones independientes.

## Operación futura, no ejecutada

Antes de una publicación autorizada: revisar diff y versiones/checksums reales, respaldar y probar recuperación según el procedimiento vigente; aplicar 0021–0023 mediante el ejecutor numerado solo si siguen pendientes y compatibles, y coordinar el despliegue que incorpora sus lectores. No iniciar esta versión sobre un esquema sin esas migraciones. No repetir importación histórica, activar workers o tocar permisos de proveedores. Los informes anteriores no se convierten en diarios.

No se ejecutó ese procedimiento ni se consultó el destino real. Los fixtures de ejecución se retiran; scripts y evidencia agregada ficticia permanecen para reproducción. No se promete rollback automático de migraciones o datos.
