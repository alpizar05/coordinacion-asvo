# Asignar 70 para informes pendientes de salidas completadas

## Alcance

Ajuste solicitado para salidas operativas completadas, incluida Cahuita. No reabre salidas ni modifica los originales conciliados. No asigna personas automáticamente, no crea informes y no ejecuta acciones reales de correo al desplegarse. No requiere migración de esquema.

- Solo inscripciones confirmadas de una salida completada pueden recibir o retirar el 70 para un informe pendiente.
- El servidor comprueba el informe de esa inscripción bajo los mismos bloqueos de salida, inscripción e informe que serializan el guardado del informe. Un informe finalizado bloquea cambios de la asignación; no se sobrescribe ni se desbloquea.
- No habilita edición, cambios de cupos, confirmación, espera, rechazo, recuperación o cancelación en salidas completadas. Mantiene los permisos actuales por unidad y Coordinación general.
- No cambia la gestión archivística de fuentes originales. La transición pura exige que el servicio operativo haya consultado expresamente el estado de informe antes de permitir completada.
- La interfaz del detalle mantiene Gestionar compacto en desktop/panel inferior móvil y añade exclusivamente la acción de 70 cuando el informe de esa persona no está finalizado. Formularios, errores, foco, pending y navegación existentes se reutilizan.
- La notificación normal de asignación se conserva cuando un coordinador guarda explícitamente; repetir la misma asignación ya satisfecha no duplica auditoría/correo. Retirar una asignación pendiente conserva el borrador y revoca sus enlaces.

## Enlace e informe

La generación de enlace privado y el formulario del 70 ya admitían salidas completadas. Se verificaron sin ampliar vigencia, alcance o permisos de tokens. El coordinador debe elegir expresamente a la persona: en Cahuita, Gestionar inscripción → Asignar como 70. Después, Herramientas → Resumen para el 70 permite generar el enlace. El borrador no acredita asistencia; finalizar mantiene la salida completada y bloquea ediciones posteriores del informe.

## Evidencia local

Con Node 26.13.1 y PostgreSQL 18.7, mediante `scripts/local-env.zsh`:

- TypeScript y lint aprobados.
- Nueve unitarias de transiciones: estados válidos/inválidos, contexto explícito de informe pendiente, confirmación de inscripción y bloqueo finalizado.
- Integración `registration-decision-contracts`: flujo completo en salida completada, sesión/rol insuficiente, inscripción no confirmada, demás acciones cerradas, versión obsoleta, doble envío concurrente, reintento sin duplicados, adaptación antigua compatible, generación de enlace, borrador sin asistencia, revocación, conservación del borrador, finalización y bloqueo posterior. Se conservan los controles existentes de rollback de notificación/FIFO.
- Integración `brief-contracts`: permisos, payload, vigencia, sustitución, concurrencia, rollback y reintentos de enlaces.
- Datos ficticios, correo demo y red bloqueada; clúster desechable retirado. Ningún token real ni mensaje real usado para estas comprobaciones.

Repetición mínima: `source scripts/local-env.zsh`; `node --test --import ./tests/unit/register.mjs tests/unit/workflow-transitions.test.mjs`; `node tests/registry-import/run-local.mjs registration-decision-contracts brief-contracts`.

## Publicación y límites

Vercel confirmó el despliegue de `86da202f40622543d7ece3886ab4ab903d036e42`: [registro](https://vercel.com/asvo-coordinacion/coordinacion-asvo/C6EyJ7RoCvZDVm9iMyiqa5W34QEW). CUA de producción en Chrome, sesión Coordinación general: Cahuita sigue completada; Gestionar inscripción ofrece Ver inscripción y Asignar como 70, sin edición, cupos, espera o cancelación. Se abrió la confirmación y se cerró con Volver/Escape sin enviar. Herramientas → Ver resumen e informes de la salida abre Compartir con el 70 y confirma que no hay informe presentado. No hubo asignación, generación de enlace, guardado de informe ni envío real. No se seleccionará ni asignará un 70 real sin que el usuario indique quién. La generación/guardado del informe se verificó con persistencia ficticia, no mediante un informe real de Cahuita. La matriz móvil exhaustiva, lectores hablados y dispositivos físicos no se presentan como verificados en esta etapa.
