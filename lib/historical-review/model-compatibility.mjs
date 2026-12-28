/** Repository evidence only; not a claim about any deployed schema. No SQL execution. */
export const modelCompatibility = [
 {source:'convocatorias.organizacion_solicitante',documentedTarget:'requests.organization',nullable:false,evidence:'migrations/0001_initial.sql',requirement:'Representación documental, no una solicitud operativa inventada.'},
 {source:'salidas.cupo',documentedTarget:'outings.capacity',nullable:false,evidence:'migrations/0001_initial.sql',requirement:'Conservar null; no calcular cupo.'},
 {source:'salidas.estado',documentedTarget:'outings.status',nullable:false,evidence:'migrations/0001_initial.sql',requirement:'No usar el default borrador.'},
 {source:'salidas.fechas_flexibles',documentedTarget:'outings.flexible',nullable:false,evidence:'migrations/0001_initial.sql',requirement:'No inferir modalidad de periodos individuales.'},
 {source:'salidas.visibilidad',documentedTarget:'outings.listed',nullable:false,evidence:'migrations/0001_initial.sql',requirement:'No asignar publicación o privacidad por defecto.'},
 {source:'inscripciones.estado',documentedTarget:'registrations.status',nullable:false,evidence:'migrations/0001_initial.sql',requirement:'No fabricar estado ni cupo/espera.'},
 {source:'inscripciones.recibida_en',documentedTarget:'registrations.received_at',nullable:true,evidence:'migrations/0001_initial.sql:276',requirement:'La baseline local permite null; no omitir columna para activar default de reloj ni generar FIFO. Verificar destino por separado.'},
 {source:'informes.estado',documentedTarget:'outing_reports.status',nullable:false,evidence:'migrations/0001_initial.sql',requirement:'No usar finalizado ni borrador como sustituto.'},
 {source:'informes.responsable_inscripcion_ref',documentedTarget:'lead_registration_id y assigned70',nullable:false,evidence:'lib/workflow-transitions.ts; migrations/0001_initial.sql',requirement:'Preservar responsable histórico incluso si su inscripción carece de estado; no ejecutar asignación operativa.'},
 {source:'inscripciones.observaciones',documentedTarget:'registrations.details.otro',nullable:true,evidence:'lib/registration-validation.ts',requirement:'El formulario actual limita a 500; archivo histórico conserva texto íntegro.'},
];
