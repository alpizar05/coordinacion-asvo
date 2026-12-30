# Reuniones en Trayectoria — etapa 5 local

29/12/2026. Implementación sobre [asistencia y estados](asistencia-estados.md) y D1–D7 confirmadas. Solo datos ficticios, PostgreSQL 18.7 desechable y Node 26.13.1; sin publicación, proveedores ni datos reales.

## Integración

La pestaña **Participaciones** de la ficha incluye una sección propia **Reuniones asistidas**, con contador, título, fecha, unidad y lugar. Tabla en desktop y filas compactas en celular, reutilizando los estilos existentes. El contador se obtiene de las mismas filas que se presentan; un fallo de consulta muestra error general, no un cero inventado.

`lib/meeting-trajectory.ts` es una consulta exclusiva del servidor y de solo lectura. Revalida los grants en una transacción de lectura con snapshot consistente y exige `meetings.trajectory` y `volunteers.read`. Consulta exclusivamente `meeting_participants` y `meetings` para la persona solicitada, filtrando **presente + realizada**. La clave primaria reunión/persona garantiza una fila por participación. No une auditoría ni agrupa por título o fecha: dos reuniones distintas el mismo día siguen siendo dos reuniones.

No se materializan participaciones adicionales: una corrección de asistencia o una cancelación se refleja al releer, conservando la evidencia y el historial de la reunión. Pendientes, ausentes, reuniones programadas/canceladas y participantes distintos de la persona consultada quedan fuera. No se estiman horas ni días.

El lugar conserva la ruta snapshot de la reunión, o el texto explícito; para una reunión virtual sin lugar físico se muestra «Virtual». Cambiar/inactivar el catálogo no reescribe el lugar histórico.

## Permisos y privacidad

- Coordinación general: proyección completa de los metadatos aprobados y enlaces al detalle autorizado.
- Administración: únicamente esos metadatos acreditados, sin objetivo, acuerdos, URL virtual, roster ni auditoría de la reunión. Tampoco recibe enlaces al detalle por su rol de Administración.
- Roles combinados: un permiso independiente de lectura de reuniones permite enlazar solo los recursos autorizados. No se amplían permisos por ver una ficha.
- Coordinación de unidad: no obtiene acceso nuevo a fichas completas o Trayectoria. Conserva su gestión de reuniones autorizadas.
- La consulta recarga grants; una principal obsoleta o con grants falsificados no concede acceso. Los fallos generales no incluyen diagnósticos SQL sensibles.

El DTO mínimo contiene `id`, `title`, `date`, `unit`, `place` y `canReadDetail`. La selección SQL no recupera acuerdos, objetivo o URL virtual. El destino del enlace sigue protegido por su autorización de servidor.

## Navegación y compatibilidad

`app/coordinacion/registro/meeting-trajectory.tsx` reutiliza ContextDetailLink. Cada fila tiene ancla `reunion-UUID`, permitida por la base vigente, y lista propia `meeting-participations`. Conserva `seccion=participations`, posición y fila al regresar; si la fila deja de acreditar, se prioriza la siguiente disponible mediante el almacén compartido. No se agregó almacenamiento, parámetros de retorno ni otro sistema de navegación.

No se modificaron `volunteerParticipations`, reglas de asistencia de salidas, conciliación, días, horas, cursos, historia conciliada o reserva. Se aclaró el mensaje vacío de la sección anterior para decir «participaciones de salidas», evitando contradecir una ficha que sí tiene reuniones. No se agregaron migraciones, backfills, notificaciones ni escrituras de acreditaciones.

## Verificación ejecutada

- **27 controles SQL nuevos** en `scripts/test-meeting-trajectory.mjs`: casos incluidos/excluidos, duplicados, mismo título/fecha, otras personas, permisos/roles combinados, grants revocados/falsificados, DTO mínimo, detalle denegado a Administración, lugar snapshot, crecimiento de auditoría sin duplicados, corrección/cancelación y lectura repetida sin efectos. La consulta funciona con conexión PostgreSQL configurada como solo lectura; hashes de tablas antes/después comprueban ausencia de escrituras.
- Regresión real de `volunteer-participation`: trayectoria anterior, conciliación versionada, motivos, evidencia desactualizada y reapertura por informes contradictorios, sin sustituir reglas por dobles.
- Regresión de decisiones de reuniones: **35 controles SQL**, incluyendo concurrencia y rollback.
- **254 pruebas unitarias** completas correctas. No se extrajeron helpers artificiales para aumentar esa cifra: la regla nueva se verifica directamente en SQL y la UI reutiliza componentes existentes.
- Contratos, TypeScript, lint, formato y `git diff --check`: correctos. Inventarios de fronteras servidor/funcionalidad incluyen la consulta.
- Build aislado y verificaciones HTTP/servidor exclusivo correctos, sin base de aplicación ni proveedores.
- **CUA con consumidores reales**, desktop **1366×900** y celular **390×844**: dos reuniones de unidades diferentes y cero métricas de salidas/horas; teclado para abrir detalle, regreso a sección/fila en ambos viewports, lista compacta sin desbordamiento. Corrección real a ausente retira una fila y regresa al siguiente registro. Administración ve un registro sin enlaces ni contenido restringido en HTML; acceso directo al detalle denegado. Coordinación de unidad recibe 404 en la ficha. Cancelación real de la otra reunión deja contador cero y mensaje vacío, conservando la evidencia presente original.
- SQL posterior a CUA: **31 reuniones, 8 participantes, 2 cambios y 2 auditorías**, ninguna reunión nueva ni participante duplicado; una corrección a ausente y una cancelación con presencia conservada. **Cero salidas, inscripciones, informes o mensajes**. [Evidencia ficticia reproducible](../../tests/meetings-visual/trajectory-verification.json). No se confunde simulación con persistencia: estos dos cambios se hicieron mediante las acciones reales en la base desechable.

El primer intento del test de catálogo usó un contexto incorrecto del selector; se corrigió el fixture para usar `meeting-create` y se repitió la integración completa afectada. No se relajaron permisos ni reglas para hacer pasar la prueba.

## Reproducción local

```sh
source scripts/local-env.zsh
npm run check
npm run lint
npm run format:check
npm run test:unit
npm run test:contracts
node tests/registry-import/run-local.mjs meeting-trajectory volunteer-participation meeting-decisions
npm run test:security:build
```

CUA: iniciar `node tests/meetings-visual/fixture.mjs --trajectory` y abrir únicamente `http://localhost:3047/audit/meetings?case=trajectory-general&view=trajectory`. Los parámetros de fixture `role=admin` y `role=unit` permiten repetir las variantes con cuentas ficticias. El verificador `node tests/meetings-visual/verify-trajectory.mjs` corresponde al escenario documentado después de corregir Mesa ficticia 02 a ausente y cancelar Reunión realizada ficticia. No constituye una suite autónoma de navegador. Detener con SIGTERM retira servidor, copia, clúster y active.json; se conservan scripts y evidencia ficticia, no datos de ejecución.

## Pendientes independientes

Etapa 6 de cierre integral; matriz visual ampliada, fallo de conexión de esta consulta por UI, lectores de pantalla hablados, dispositivos físicos, otros motores, zoom/forced-colors, CI remota, infraestructura y retención institucional. No se declara accesibilidad global ni se completa el módulo superior. Sin publicación autorizada o automática.

## Continuidad de cierre

La [auditoría integral local de etapa 6](auditoria-final.md) consolidó las verificaciones y límites de etapas anteriores. Retención institucional y controles ampliados siguen pendientes; no implica publicación.
