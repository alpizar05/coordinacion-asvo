# Reuniones: asistencia, estados y correcciones — etapa 4 local

29/12/2026. Sobre D1–D7 confirmadas y la gestión de [etapa 3](gestion-coordinacion.md). Solo datos ficticios, Node 26.13.1 y PostgreSQL 18.7 desechable. Sin publicación, proveedores ni base real.

## Comportamiento implementado

Desde el detalle se registra cada persona como **pendiente, presente o ausente**. No se convierte un pendiente en ausencia. Registrar asistencia en una reunión programada no acredita participación.

**Marcar como realizada** exige revisar explícitamente fecha y asistencia, al menos una persona y fecha no futura según el reloj SQL de Costa Rica. Permite pendientes, cuyo número se muestra antes de confirmar. Solo presente + realizada es elegible para la proyección futura; esta etapa no modifica Trayectoria.

**Cancelar** exige motivo y confirmación explícita del impacto sobre las personas presentes. Conserva participantes, asistencia e historial, sin acreditar participación ni permitir reapertura. Se puede cancelar una reunión programada o realizada.

**Corregir asistencia/datos** en realizadas o canceladas exige motivo. El editor conserva el estado y la evidencia del servidor: editar no confirma, cancela ni reabre implícitamente. Para retirar una persona con evidencia primero debe corregirse explícitamente su asistencia a pendiente. No hay eliminación física, horas ni comunicaciones.

## Contratos y seguridad

- `lib/meeting-decision-input.ts`: validación pura de FormData, campos independientes, valores permitidos, roster exacto, motivo, confirmación y versión de la revisión. El estado y la lista usados para transiciones proceden del servidor.
- `lib/meeting-decisions.ts`: caso de uso acotado, reutiliza consultas autorizadas y `updateMeeting`. Los conflictos de versión/acceso y precondiciones sin campo editable permanecen generales.
- `lib/meeting-management.ts`: revalida grants, unidad, recursos, versión, catálogo y reloj dentro de la transacción existente; conserva bloqueos y auditoría atómica. Se distinguen operaciones de asistencia, realización, cancelación y corrección.
- `app/actions/meetings.ts`: autentica, ejecuta y revalida únicamente después de `saved === true`. La UI comprueba además el payload obligatorio mediante `checkedMeetingResult`.
- `attendance.tsx`: reutiliza ActionModal/FormField; conserva selección y motivo ante errores, resumen navegable, pendientes/inFlight/finally y bloqueo de cierre. Los diálogos permanecen montados aunque cambie el estado; solo se ocultan los disparadores ya inaplicables.

No se necesitó otra migración: 0027 ya admite estados, participantes y auditoría. No se ejecutó sobre una base persistente.

## Hallazgos corregidos

1. El JSON de auditoría de reuniones se enviaba como string serializado; el driver lo conservaba como valor JSON de texto. Se usa `tx.json(changes)`, con prueba de estructura before/after y conservación de participantes al cancelar. Sin backfill: esta funcionalidad todavía no se publicó ni usó datos reales.
2. La regla visual de botones prevalecía sobre `hidden`, dejando visible una transición ya inaplicable. Se agregó un selector exclusivo de Reuniones, sin cambios globales.
3. La actualización RSC podía ocultar el disparador después del cierre y dejar el foco en body. Un efecto acotado devuelve el foco a «Asistencia y estado» cuando desaparece el disparador y no hay otro foco válido. Verificado tras realización en consumidor real. La guarda final evita ejecutarlo en la entrada inicial a una reunión ya cerrada; revisada estáticamente y por TypeScript/lint después del recorrido CUA, sin presentar esa entrada inicial como comprobación visual nueva.

## Evidencia ejecutada

- TypeScript, lint y formato: correctos.
- Suite unitaria completa: **254 pruebas, 0 fallos**. Cuatro nuevas cubren errores independientes, FormData malformado, revisión/versiones, confirmación y elegibilidad sin mutación.
- Contratos completos: correctos, incluidos payload requerido, respuestas no confirmadas y límites de servidor/autorización.
- Integración real sobre clúster desechable: **35 controles de decisiones**, **17 de acciones/editor** y **54 de reuniones**. Permisos sin sesión/Administración/unidad ajena/revocación, futuras/vacías, pendientes, correcciones, no reapertura, versiones obsoletas, dos decisiones simultáneas, rollback ante fallo de auditoría, reintento y cero efectos en salidas/inscripciones/informes/correo/enlaces.
- Build aislado con red/base bloqueadas y controles HTTP locales: correcto. También se mantiene el rechazo de importar la base desde cliente. La primera ejecución HTTP fue bloqueada por el sandbox; se repitió autorizadamente y pasó.
- CUA con consumidores reales: **1366×900 y 390×844**; capturas en la sesión de revisión local. Error general y varios mensajes por campo simultáneos, payload incompleto, rechazo antes del commit, conservación, resumen/foco, Escape durante pending, doble clic, reintento, revisión requerida, parcial realizada, corrección con motivo, cancelación roja con confirmación, corrección de datos cancelados y regreso con búsqueda/fila conservadas. Sin desbordamiento observado.
- SQL posterior a CUA: **31 reuniones, 6 participantes, 6 cambios/auditorías**, sin crear nuevas reuniones; principal cancelada versión 6 con un presente/un ausente y título corregido; segunda realizada con dos pendientes conservados. **Cero mensajes, salidas, inscripciones o informes.** [Evidencia estructurada](../../tests/meetings-visual/attendance-verification.json).

Las respuestas malformadas/rechazadas del fixture se simulan **antes** del commit; los seis cambios exitosos se confirmaron por SQL real. No se afirma ausencia de efectos ante una respuesta perdida después del commit. La recarga del fixture por la corrección CSS reinició su contador de fallos y se repitió la secuencia sin fabricar guardados.

## Reproducción y límites

```sh
source scripts/local-env.zsh
npm run check
npm run lint
npm run format:check
npm run test:unit
npm run test:contracts
node tests/registry-import/run-local.mjs meeting-decisions meeting-editor meetings
npm run test:security:build
```

Para repetir la revisión visual: `node tests/meetings-visual/fixture.mjs --attendance`, navegar solamente a `http://localhost:3047/audit/meetings?case=attendance-main&fault=sequence`. Las respuestas con fallos preceden al guardado real; un caso nuevo sin `fault` permite probar éxitos directamente. El verificador `node tests/meetings-visual/verify-attendance.mjs` corresponde al escenario documentado, no es un recorrido CUA autónomo. Al terminar, detener el fixture con SIGTERM: retira copia, procesos, clúster y active.json. Se conserva únicamente evidencia ficticia reproducible.

Pendientes independientes: Trayectoria (etapa 5), cierre integral (6), matriz ampliada/roles por UI y concurrencia visual, respuesta perdida tras commit por UI, lectores hablados, dispositivos físicos, otros motores, zoom/forced-colors, CI remota, retención institucional y autorización de publicación. No se declara accesibilidad integral ni se completa el módulo superior.

## Continuidad de etapa 5

La [proyección de reuniones en Trayectoria](trayectoria.md) se implementó y verificó posteriormente en el alcance local documentado. Los pendientes de este informe describen la etapa 4 histórica; el cierre integral y los controles ampliados siguen separados.
