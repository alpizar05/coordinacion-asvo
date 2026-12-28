# Diseño de representación histórica ASVO — fase 2

**Estado: propuesta documental local; no implementada ni aprobada para aplicar datos. `aplicable=false`.** Se ejecutó exclusivamente análisis de código, esquema versionado y documentos del lote. No SQL, conexiones a destino, migraciones, importadores, cambios funcionales, correo, Graph, cargas o publicación. Las autorizaciones de fases anteriores no autorizan esta aplicación futura.

## 1. Decisión recomendada

Crear una **capa archivística separada de las tablas operativas**, con relaciones históricas propias y correspondencias explícitas al padrón y al catálogo único de Lugares. No insertar solicitudes, salidas, inscripciones o informes artificiales para satisfacer el esquema actual. No crear otro padrón o catálogo maestro histórico.

El archivo conserva qué dice la fuente, qué equivalencia documental se aprobó y qué sigue desconocido. Un vínculo con una ficha actual no convierte el documento en operación actual, no acredita asistencia y no publica sus datos.

| Alternativa | Consecuencia | Evaluación |
| --- | --- | --- |
| Hacer nullable el dominio operativo | Exige revisar consultas, UI, estados, cupos, permisos y defaults de toda la plataforma. Aun sin NOT NULL puede activar consumidores existentes. | Descartar para esta etapa: alcance/riesgo altos y reglas históricas distintas. |
| Insertar filas operativas con flag `historico` | Todos los lectores, vistas, cron y acciones tendrían que filtrar correctamente; omitir uno produce efectos o exposición. | Descartar: ocultar no es aislamiento. |
| Guardar solo JSON en el staging DEMO | Conserva texto, pero su identidad depende del lote y sus vínculos apuntan a entidades operativas; insuficiente integridad/lectura tipada/versionado. | Conservar como antecedente; no reutilizar como motor o fuente de verdad nueva. |
| Archivo relacionado y versionado, separado | Admite desconocidos, evidencia y reserva sin alterar el dominio vivo. Lecturas históricas futuras se integran explícitamente. | **Recomendada**, mediante implementación acotada y pruebas posteriores. |

La selección del modelo es una recomendación técnica, no autorización de nuevas pantallas, permisos, carga o equivalencias institucionales.

## 2. Evidencia actual y precedencia documental

Se contrastaron [especificación de siete CSV](../../outputs/migracion-final-asvo-2026/especificacion-importador/Especificacion%20importador%20historico%20ASVO%20siete%20CSV.md), diccionario y documentos de decisiones del lote; [fase 1](revision-historica-siete-csv.md), [evaluación de Lugares](migracion-historica-lugares.md), revisor puro, esquema numerado 0001–0009, transiciones, participación, informes, permisos y outbox. La especificación/perfil y decisiones específicas posteriores precisan instrucciones generales antiguas de las plantillas; por ejemplo, agrupación documental no exige una organización inventada ni 70 histórico una inscripción operativa confirmada.

El documento sobre 140 informes precede al retiro confirmado de uno; el conjunto principal vigente tiene 139. Las equivalencias de 748 segmentos pertenecen al universo documentado de esa decisión: no son 748 inscripciones principales de este lote. Los 37 periodos extendidos comprobados antes prevalecen sobre el párrafo auxiliar que decía 34; no se reabren fechas confirmadas.

**Referencia de lote** (evidencia de fase 1, no nueva ejecución): 135 convocatorias, 142 salidas, 531 inscripciones, 139 informes y 2132 revisiones principales; cero asistencia/fotos. Reserva: 398 inscripciones y 898 revisiones. 41 recepciones desconocidas, 40 estados de inscripción desconocidos, 139 estados de informe desconocidos y 10 controles de responsables sin estado. No son constantes universales del código.

La publicación de Lugares aplicó 0006–0009 y dejó el catálogo vacío en aquella comprobación. No se consultó su contenido actual. Tampoco se verificaron padrón, duplicados o esquema actual de destino. Todas las correspondencias siguen **no comprobadas contra destino**.

### Incompatibilidades operativas relevantes

| Evidencia local | Incompatibilidad histórica |
| --- | --- |
| [0001](../migrations/0001_initial.sql): requests.organization/activity obligatorios | 134 agrupaciones con organización desconocida no son solicitudes organizativas encontradas. |
| 0001: outings.capacity/flexible/status/unit y columnas posteriores de visibilidad | Salidas sin cupo/modalidad/estado/publicación; unidad literal fuera de catálogo. |
| [workflow-transitions](../lib/workflow-transitions.ts): revisión/confirmada consumen cupo | Equivalencia documental `confirmada` no puede reservar ni confirmar una inscripción viva. |
| 0001: received_at nullable al final, pero conserva default técnico | No hace falta otra migración de nulabilidad. Nunca omitir columna para generar reloj/FIFO ficticios. |
| 0001: reports.status default finalizado y CHECK borrador/finalizado | Los informes desconocidos no admiten sustitución por ninguno de esos estados. |
| 0001: volunteer_attendance_evidence lee informes finalizados | Insertar un informe finalizado alimentaría evidencia de asistencia. |
| [outing-report](../lib/outing-report.ts), [outing-brief](../lib/outing-brief.ts) | Servicio de Guardar/Finalizar y asignación operativa del 70 no representan al responsable histórico sin estado. |
| [participaciones](../lib/volunteer-participation.ts), [resumen](../lib/coordination-summary.ts) | Leen operaciones/estados actuales y tareas pendientes; no deben contar documentos nuevos automáticamente. |
| [historical-import.sql](../historical-import.sql) y scripts/import-historical-beta.mjs | Staging DEMO vinculado a operaciones, estados/fechas sintéticos, escritura de personas/pólizas/fotos. No usar para el lote final. |
| [0007](../migrations/0007_outing_place_snapshots.sql), [0008](../migrations/0008_place_information.sql), [0009](../migrations/0009_place_photos.sql) | Vínculos y copias aprobadas operativas; no solucionan desconocidos ni identifican lugares del archivo por nombre. |

## 3. Valor histórico, precisión y estado técnico

Cada registro conserva el objeto `raw` del revisor (todos los encabezados, valores textuales íntegros) y su fuente exacta. Los bytes CSV permanecen como evidencia privada con huella; `raw` no pretende conservar comillas/BOM o posición física byte por byte. No se neutralizan fórmulas dentro de la evidencia, solo en exportaciones de presentación.

La representación persistente propuesta proyecta valores tipados donde aportan relaciones/validación, con metadatos por campo para: conocido, desconocido documentado, no resuelto o no aplicable **solo si la fuente lo acredita**. No usar estas condiciones como estados de salida/inscripción/informe. No duplicar un mismo valor normalizado en dos columnas/JSON que puedan divergir: la proyección tipada es el valor consultable, `raw` es su evidencia inmutable y los metadatos explican la transformación.

- Vacío de origen → null con literal vacío conservado, no cero/false/N/A.
- False y cero respaldados se conservan como valores, sin convertirlos en desconocidos.
- Día conocido → fecha, sin añadir zona/hora. Fecha-hora conocida → instante y literal con su offset original.
- Hora parcial o fecha original no normalizable → literal y precisión documentada, sin inventar medianoche. El timestamp técnico del lote va separado.
- Original `completada` y equivalencia aprobada `confirmada` se guardan ambos como **clasificaciones históricas**, con evidencia; nunca registrations.status ni una transición.
- `pendiente` de revisión no es estado de informe. Campo histórico desconocido permanece null; existencia del documento y revisión se presentan por separado.
- Los textos largos/multilineales se conservan íntegros. Un límite de seguridad de entrada puede rechazar el paquete con diagnóstico; no truncar ni replicar el máximo 500 del formulario vivo.

## 4. Modelo lógico mínimo propuesto

Nombres conceptuales en un namespace de base **`asvo_history`**, que no existe por este documento. Su uso evita colisiones con el staging legado `historical_import_*`. No es una plataforma genérica de entidades: los siete tipos de entrada y sus proyecciones son cerrados. No se crea un framework de operaciones.

| Pieza conceptual | Responsabilidad e invariantes |
| --- | --- |
| `batches` | Versión de paquete/perfil/transformador/decisiones y plan; hashes, estado técnico y actor/instantes de incorporación. Identidad del paquete separada de las entidades. |
| `records` | Identidad estable por namespace + entidad + referencia. Conservar exactamente originId SHA-256 del revisor, como texto; no convertir/truncar a UUID ni recalcular por hash del paquete. Un identificador interno opcional no reemplaza esa clave única. |
| `record_revisions` | Revisión inmutable por registro + contenido canónico + perfil de transformación. `raw`, metadatos de precisión y procedencia. Misma entrada/transformación reutiliza revisión; cambio explícito conserva la anterior. |
| `batch_members` | Revisión exacta de cada registro que integra una versión del paquete, ámbito principal/reserva y selección. No resolver relaciones contra «la última revisión» de otro lote. |
| Proyecciones cerradas de convocatoria, salida, inscripción e informe | FKs y campos consultables nullable descritos abajo. Cada fila pertenece exactamente a su record/revisión y tipo correcto, nunca a una identidad genérica de otra entidad. |
| Proyecciones de revisiones documentales | Registro afectado/campo, decisión, evidencia/autor/fecha originales y clasificación. No ejecutar valor_propuesto. |
| Asistencia/fotos | Contrato reservado, cero filas permitidas en este perfil. No habilitar IO ni evidencia operativa. Definir proyección física solo al autorizar un perfil que las incluya. |
| `person_matches` | Historial de correspondencia exacta: identificación histórica, volunteer_id opcional, prueba/version del destino, estado técnico/actor. No replica ficha maestra ni resuelve ausencia con altas. |
| `place_matches` y eventos de revisión | Correspondencia opcional de ruta/nodo documental con `public.places`, alcance/fuente/versiones y decisión. No segundo catálogo maestro. |

No es necesario multiplicar tablas para cada atributo; la implementación posterior justificará índices/columnas por las relaciones y lecturas reales. Esquema separado no es por sí solo autorización ni protección frente al mismo usuario SQL con privilegios amplios.

```mermaid
flowchart TD
  B[Versión del paquete] --> M[Miembros: registro y revisión exacta]
  M --> C[Convocatoria documental]
  C --> S[Salida histórica]
  S --> I[Inscripción histórica]
  S --> R[Informe histórico]
  R -->|responsable: misma salida e identificación| I
  I --> PM[Correspondencia exacta revisada]
  PM -.-> V[Padrón existente: solo referencia]
  C --> LP[Ruta y lugar convocado originales]
  S --> LP
  R --> LV[Lugar visitado original]
  LP --> LM[Correspondencia de Lugares revisada]
  LV --> LM
  LM -.-> P[Catálogo único places]
  M --> Q[Revisiones documentales]
  B -.-> RES[Reserva: evidencia fuera de aplicación]
```

### Integridad relacional y versiones

Salida referencia convocatoria histórica; inscripción referencia salida histórica; informe referencia salida e inscripción responsable históricas. No FKs hacia requests/outings/registrations/outing_reports para poder existir. La persona maestra es una correspondencia opcional, no la identidad del registro histórico.

Diseñar restricciones compuestas que demuestren entidad, ámbito y pertenencia al mismo conjunto de revisiones. Una FK a records sin comprobar su tipo no basta. Al seleccionar una versión del paquete, todos sus padres y responsables deben resolver a miembros principales de esa versión. Validación de identificación y salida del responsable, unicidades y relaciones obligatorias deben ser verificables por constraints y validador, no solo UI.

Los IDs padre son estables; la versión exacta de sus valores se obtiene desde `batch_members` del mismo paquete aprobado. No mezclar el hijo de un paquete con el padre actualizado de otro. Las lecturas siempre declaran lote/revisión; no hay «último» global implícito.

Reserva se conserva íntegra en artefactos privados (398/898 según corte), con scope y evidencia. **Su presencia en el ZIP no autoriza persistirla en el destino.** Para una importación principal, batch_members aplicables/proyecciones contienen solo principal; el manifiesto registra balance/huellas de reserva. Una persistencia archivística futura de reserva requiere selección/autorización específica; si se implementa, las relaciones entre ámbitos se prohíben por defecto. No usar una FK de responsable a reserva para completar el principal.

## 5. Correspondencia de los siete CSV

La tabla agrupa los 104 campos del diccionario; los no proyectados continúan en `raw` con su literal, sin pérdida. Los nombres de columnas físicos son propuesta, no SQL ejecutable.

| Origen | Representación propuesta y null/precisión | Relación/validación | Efecto que permanece fuera |
| --- | --- | --- | --- |
| Todas las referencias + fuente_archivo/fuente_registro | Identidad textual estable, revisión, fuente exacta y huellas | Referencia única por namespace/entidad; fuente rastreable | No IDs ligados a nombre o paquete |
| convocatorias: titulo, organizacion_solicitante, contacto_nombre/correo/telefono, actividad, plan_trabajo | Atributos históricos nullable; teléfonos texto; organización desconocida explícita | Agrupación documental, no prueba de solicitud organizativa | No INSERT requests/contactos/personas |
| convocatorias: lugar/unidad | Literal, ruta propuesta y clasificaciones independientes | Correspondencias opcionales revisadas | No crear unidad ni lugar por default |
| convocatorias: requisitos/logistica_general | Texto íntegro de esa ocasión | No heredar del catálogo actual | No publicar ni alterar logística viva |
| salidas: convocatoria_ref, titulo | Relación histórica obligatoria; título original | Padre principal dentro del conjunto revisado | No crear una request ficticia |
| salidas: lugar/unidad | Ruta/etiqueta y clasificación histórica | Lugar terminal revisado; unidad operativa puede seguir desconocida | No acceso por jerarquía/nombre |
| salidas: inicio/fin | Fechas de día de la salida histórica | Fechas reales y orden; conservar periodos confirmados | No deducir estado/modalidad |
| salidas: fechas_flexibles/cupo/estado/estado_original/visibilidad | Boolean/int/text nullable, estado original y equivalencia separados | Los 142 desconocidos aprobados permanecen null | No defaults borrador/privada/false/cupo calculado |
| salidas: limite_inscripcion/motivo_estado | Fecha/motivo solo si constan | Null no se completa con inicio o relato ajeno | No cerrar/abrir inscripciones |
| salidas: requisitos/logistica/transporte/alimentacion/hospedaje | Texto propio íntegro | No inferir disponibilidad o herencia | No copiar logística de Lugares |
| inscripciones: salida_ref/identificacion | FK histórica; identificación textual íntegra/normalización reversible | Correspondencia exacta a padrón posterior; 12 dígitos no se truncan | No alta/corrección de persona ni póliza |
| inscripciones: llegada/regreso | Periodo propio, fechas reales | Conservar periodo extendido aprobado sin recortarlo al bloque | No flexible=true, promoción o nuevo bloque |
| inscripciones: estado/estado_original/motivo_estado | Clasificaciones históricas y evidencia de equivalencia nullable | No tratar técnico confirmada como operación | No reservar cupo/espera/FIFO |
| inscripciones: recibida_en | Instante conocido o null; evidencia/precisión original separada | 41 desconocidas, sin reloj de importación | No orden FIFO inventado |
| inscripciones: transporte_propio/espacios_ofrecidos | Boolean/int nullable | Conservar cero/false; inconsistencias no resueltas visibles | No reserva de transporte |
| inscripciones: restricciones_alimentarias/observaciones | Texto restringido e íntegro; observaciones >500 admitidas en archivo | Proyección mínima por audiencia | No ampliar ficha médica ni difusión |
| inscripciones: interes_70/es_70/participacion_historica | Evidencia o declaración histórica nullable | Interés, responsabilidad y asistencia son conceptos distintos | No details.assigned70 ni asistencia |
| informes: salida_ref/responsable_inscripcion_ref/responsable_identificacion | Relaciones históricas y redundancia documental de identificación | Misma salida/identificación; varios responsables permitidos | No asignar 70 operativo |
| informes: estado | Estado histórico null; existencia/revisión independientes | 139 desconocidos; decisión de 140 previa al retiro | No borrador/finalizado artificiales |
| informes: inicio_real/fin_real/lugar_visitado | Fechas y lugar efectivo declarados, sin fallback al convocado | Diferencias aprobadas preservadas; lugar con correspondencia propia | No alterar bloque ni vínculo de lugar convocado |
| informes: labores/tipo_gira/acciones/responsable_actividad/observaciones | Texto íntegro, clasificación literal y datos internos mínimos | Funcionario como texto histórico; no nueva ficha maestra | No finalizar, generar asistencia o contactos |
| informes: presentado_en/actualizado_en | Instante original o null, precisión respaldada | No clock_timestamp como hecho | No tarea completada por presencia |
| revisiones: archivo/registro_ref/campo/valores/motivo/estado/decision/autor/fecha | Caso documental con fuente, decisión y fecha originales; null permitido | Revisión resuelta no implica aplicación; probable no definitivo | No ejecutar propuestas o inventar revisado_en |
| asistencia: referencias/identificacion/asistencia/observacion | Cero filas en este perfil; futura evidencia documental separada | Nueva fila cambia alcance y bloquea revisión | No attendance_resolutions/evidence automática |
| fotos: destino/origen/referencia/archivo/posición/descripción/crédito/autorización/fuente | Cero filas; contrato documental reservado | Un destino; no archivos/galería actuales por inferencia | No PUT/GET/DELETE ni fotos de catálogo |

### Persona ausente, duplicada o todavía no comparada

Sin instantánea, match=`no_comprobado` y volunteer_id=null. Con evidencia autorizada: exactamente una identificación válida produce una coincidencia propuesta; cero produce `ausente`, varias `conflicto`. Deben bloquear la aplicación de esas inscripciones según la especificación, sin crear ficha, buscar por semejanza o escoger la primera. No autorizar carga parcial para eludir una dependencia de informe; si se presenta un subconjunto posterior debe ser relacionalmente cerrado y autorizado.

El archivo puede describir y revisar la identificación sin FK maestra resuelta, pero **no** implica que el plan esté listo. Un cambio posterior del padrón invalida la prueba de correspondencia relevante; revalidar antes de aplicar. Datos maestros actuales no sustituyen los literales personales históricos ni se copian innecesariamente al archivo.

## 6. Lugares: jerarquía documental y catálogo único

### Ejemplo aclarado por el usuario

```text
Área de Conservación Central
└── Parque Nacional Volcán Irazú
    └── Sector Prusia ← destino terminal de la convocatoria
```

Representa tres nodos, cada hijo con un padre, y un vínculo de la convocatoria al terminal. Se conserva el texto completo, la ruta documental y su origen. El ejemplo es una aclaración de modelo aportada por el usuario, no un inventario oficial o aprobación para crear esas tres fichas.

### Anexo de propuestas, no octavo CSV obligatorio

Añadir en una implementación posterior un **anexo versionado de revisión** fuera del lote fuente, por ejemplo `lugares-propuestos.json` y `correspondencias-lugares.csv`. No cambiar encabezados ni ampliar silenciosamente los siete CSV de entidad. El anexo se incorpora por hash al plan revisado y no es un catálogo maestro paralelo.

| Parte | Campos mínimos propuestos |
| --- | --- |
| Ruta fuente | Entidad/ref/campo, literal exacto, hash de registro, separador observado y regla versionada de segmentación |
| Nodo candidato | candidate_ref estable, nombre literal/normalizado para búsqueda, parent_candidate_ref, tipo propuesto o desconocido, evidencias y decisión |
| Resolución | Candidato → place_id/versión opcionales, revisión de ruta/cadena/estado y evidencia de destino; no comprobado/revisar/coincidencia propuesta/nuevo propuesto/conflicto/descartado |
| Vínculo de registro | Nodo terminal aprobado por cada campo (convocatoria, salida, informe visitado), texto histórico y snapshot mínimo del catálogo revisado |

Una candidate_ref puede asignarse de modo determinista desde una referencia de ruta y ocurrencia inicial, y luego persistirse en el anexo. **No** es el UUID maestro. Si cambia el nombre/padre, no recalcular identidades en silencio: presentar edición, alias o nueva entidad como decisión. La deduplicación exacta de propuestas de una misma ruta no demuestra identidad real.

### Segmentación y conflictos

- ` — ` se propone como jerarquía por la convención aclarada. Variantes ` - ` y ` – ` necesitan regla explícita y revisión; guiones internos y comas se conservan.
- NFC/espacios se pueden normalizar para comparar, manteniendo literal. No borrar acentos/puntuación para fusionar.
- Un nombre bajo padres distintos no es el mismo lugar por defecto. Una ruta corta tampoco prueba un nuevo nodo raíz. Resolver por ruta completa, aliases autorizados y evidencia, no posición del segmento solamente.
- Los 76 candidatos mecánicos del análisis anterior no son 76 altas: faltan las rutas con guion espaciado y una resolución de contexto.
- «Pueblo de Tortuguero» solo y bajo «Limón — Pococí» queda como correspondencia pendiente; no duplicar/fusionar. «Estaciones de Conservacion de ASVO» puede ser una agrupación y no un lugar: si no representa un nodo real, conservar ese prefijo documental sin inventar un padre físico.
- Tipo no se deduce universalmente de profundidad o prefijo; activo no se deduce de una actividad pasada. El módulo actual exige ambos al crear: son decisiones de catálogo necesarias, no hechos históricos que puedan inventarse.

Crear padres antes de hijos solo después de revisar el anexo y autorizar la carga de catálogo. Reutilizar políticas/validaciones de Lugares, intención estable por candidato y registro durable de correspondencia; si se pierde respuesta, recuperar el resultado por intención, no repetir con UUID nuevo. Serializar revisión del lote y revalidar cadenas/versiones. No reubicar una ficha existente por la jerarquía de un documento anterior: conservar ruta histórica y mostrar discrepancia actual.

Un lugar inactivo puede ser referencia histórica válida; no activarlo para forzar el selector operativo actual. La eventual resolución archivística requiere un servicio de lectura interno general con propósito histórico explícito, sin reutilizar el selector de nuevas convocatorias para eludir su elegibilidad ni cambiarlo globalmente. FK restrictiva y snapshot mínimo mantienen la referencia; no confundir estado actual con estado de la salida antigua.

### Instantánea y separación del lugar visitado

El vínculo histórico guardará: literal/ruta fuente, nodo terminal documental, UUID maestro si se aprueba, nombre/ruta/versiones revisados, actor/momento técnico y versión de decisión. No duplicar ficha técnica, notas internas, teléfonos, logística o fotos. Es un vínculo de archivo con contrato propio mínimo, no `PlaceSnapshot` operacional falsificado para pasar validación. Puede reutilizar parsers puros de nodos/versiones cuando encajen; no ampliar PlaceSnapshot para inventar estado público.

`informes.lugar_visitado` se resuelve independientemente del lugar convocado. Una diferencia puede ser legítima o necesitar revisión; no sobrescribirla. Ausencia de match de lugar puede conservarse como referencia pendiente si el plan posterior autoriza importar solo el documento literal; nunca declararla asociada. Esto no relaja el bloqueo específico de personas ausentes de la especificación.

Asociar no importa fotos/logística, unidad, disponibilidad, funcionarios o permisos. El módulo maestro de funcionarios sigue ausente; responsable_actividad continúa texto histórico. El literal de unidad «Salida general (mantenimiento, colaboración en oficinas, ferias)» no es un lugar ni una unidad creada por este diseño.

## 7. Lectura futura, asistencia y no duplicación

No modificar ahora `volunteerParticipations`, Resumen, Informes, catálogo público o estadísticas. Una integración futura ofrecerá lectura histórica explícita, por ejemplo «Registro documental de participación», distinguiendo:

1. Documento de inscripción/participación histórica.
2. Informe histórico y responsabilidad documentada.
3. Evidencia de asistencia y eventual conciliación autorizada, no derivada del estado.

Para casos con correspondencia a operaciones ya existentes, una relación separada revisada origen→entidad operativa permitirá evitar doble conteo. No unir por persona+fecha+lugar, ni asumir que marcas DEMO coinciden con nuevas referencias. La vista futura deberá agrupar por identidad de participación aprobada, no sumar documentos/informes como personas o asistencias. Las métricas de días/horas quedan sin definir hasta contar con reglas y evidencia aprobadas.

Un documento no genera tarea «informe pendiente», calendario, enlace privado, invitación, certificado, póliza o notificación. La edición documental futura conserva versiones; no habilitar el formulario vivo para finalizar un informe histórico.

## 8. Autorización y privacidad propuestas

Estas operaciones **no existen en la matriz actual** y no se implementan por el diseño. Propuesta conservadora inicial, pendiente de aprobar al implementar:

| Operación futura | General | Admin sola | Unidad | Público / enlace de 70 |
| --- | --- | --- | --- | --- |
| Revisar plan/archivo y correspondencias | Sí, política específica propuesta | No implícito | No hasta alcance explícito | No |
| Aplicar lote histórico autorizado | Sí con plan/destino vigentes; política propia | No implícito | No | No |
| Crear/revisar lugares reales | Políticas places actuales | No | No | No |
| Corregir padrón/pólizas | No por importar historia; conserva matriz actual | Solo por sus operaciones existentes separadas | No | No |
| Leer historia en trayectoria | Proponer acceso mínimo; política específica | Decisión pendiente, no derivar de volunteers.read | Solo si clasificación de acceso se aprueba | No por defecto |

Clasificación histórica de unidad y **alcance de acceso** son campos distintos. Si el literal no corresponde a unidad operativa conocida, no adjudicar Voluntariado General para resolver permisos. Primera versión conservadora: registros no clasificados visibles únicamente a general mediante política específica. La institución debe aprobar si habrá lectura por unidad y cómo se revisará esa clasificación. No deducirla del lugar o de las unidades actuales de la persona.

La credencial de aplicación futura del archivo debería tener solo permisos de escritura de ese namespace y lectura mínima de correspondencias; ninguna escritura a padrón/pólizas/operaciones/outbox. Aprobar/probar esa separación pertenece a infraestructura futura. No afirmar que un schema separado la impone hoy.

Restringir identificaciones, contactos, restricciones alimentarias, textos de observaciones y autores de decisiones según necesidad. DTOs mínimos, exportación autorizada y sin PII en logs, errores técnicos o navegador. No localStorage con fichas/identificaciones/respuestas. No exposición a PDP o enlaces existentes. Hash de datos de baja entropía tampoco los convierte en anónimos; manifiestos y correspondencias reales son privados. Sin política nueva de retención/borrado automático.

## 9. Fronteras de efectos y auditoría futura

| Frontera actual | Aislamiento exigido y comprobación posterior |
| --- | --- |
| Solicitudes/creación/editor/series y transiciones | Importador no invoca esas acciones/servicios para documentos. No INSERT/UPDATE en tablas operativas; snapshots de esas tablas iguales antes/después en pruebas. |
| Cupos/espera/FIFO | Ninguna inscripción histórica participa en consultas de ocupación/promoción; received_at desconocido no se rellena. |
| Informes/asistencia | No writes outing_reports/attendance_resolutions ni vistas operativas que lean el archivo. Ningún finalizado inventado. |
| Padrón/pólizas | Lookup mínimo autorizado; permisos SQL y pruebas negativas contra escrituras. |
| Outbox/cron/recordatorios | Cero mensajes nuevos o cambios a mensajes previos; writer sin permisos de cola. No llamar dispatch/flush ni iniciar worker. Cron continúa con reglas actuales, sin leer el archivo. |
| Enlaces/invitaciones | No generation, revocation o tokens por importar. Vigencia privada del dominio vivo intacta. |
| Lugares/fotos | Plan de catálogo separado y expresamente autorizado; writer de historia sin privilegios implícitos de catálogo o Graph. No triggers de fotos invocados al guardar un documento. |
| PDP/búsqueda/logística/resumen | No UNION/join automático del archivo; pruebas de ausencia en HTML/JSON y de resultados anteriores iguales. |
| Auditoría | Eventos técnicos propios atómicos con lote/correspondencias. No simular «Confirmó inscripción», «Finalizó informe» o verificador original. |
| Migración/inicio/build | Migración futura DDL explícita sin seeds/importación ni IO. Nunca ejecutar aplicación por import de módulo, Next startup o build. |

Auditar todos los triggers y trabajos de fondo **del destino real** antes de aplicar; la inspección del repositorio no prueba su ausencia allí. El script DEMO y sus marcas quedan intactos y fuera de las dependencias; usar barreras de imports/red ya existentes para revisión, no una bandera dry-run alrededor de escrituras.

## 10. Idempotencia, cambios y recuperación

Plan ligará namespace, hashes del lote/decisiones/anexo de lugares, perfil, versión del transformador y evidencia de destino. El ID del plan es distinto de la identidad de cada registro. Su autorización queda invalidada al variar contenido, selección o correspondencias relevantes; no reaprobar registros sin cambios por un reloj técnico.

Mismo origen/contenido → reutilizar identidad/revisión y cero nuevos efectos. Mismo origen con otro contenido → diferencia visible, revisión nueva solo tras autorización; no overwrite. Una corrección de referencia requiere correspondencia de sustitución explícita que conserve la anterior. La reserva no crea entidades principales por una segunda ejecución.

La aplicación posterior debe tener exclusión concurrente por namespace/lote, revisión de idempotencia dentro de transacción y auditoría atómica. Propuesta inicial: validar todo y aplicar un lote principal en transacción única, si volumen/tiempo lo permiten; para chunks, diseñar membresía/publicación del lote y reanudación antes de implementarlos. No hacer visibles relaciones parciales ni resolver fallos reejecutando todo con IDs nuevos.

Crear catálogo real y almacenar archivo son fases separadas: si el archivo falla después de crear un lugar autorizado, conservar la correspondencia y señalar estado parcial; **no borrar el lugar como compensación** (podría estar compartido). Recuperación/reintento revisan versiones actuales. Respaldo y restauración de prueba en base desechable serán necesarios antes de una futura operación real; no prometer rollback automático de cambios ya usados por otras entidades.

## 11. Cambios de esquema futuros estrictamente necesarios

Solo después de aprobar el diseño y autorizar una etapa de implementación local:

- Namespace archivístico con identidades/revisiones/miembros y proyecciones relacionales cerradas, constraints de tipo/ámbito/referencias y auditoría.
- Correspondencias opcionales restrictivas hacia personas/Lugares, con estado de revisión y prueba/versiones. No cascade destructiva, no otra tabla de personas/lugares.
- Índices por namespace/ref, lote, padres históricos e identificación/correspondencia solo según consultas concretas. Evaluar volumen con datos ficticios.
- Persistencia de selección/plan/destino autorizado; no columna `historico` en todos los operativos.

No se justifica por ahora cambiar 0001, editar checksums, hacer nullable todo el dominio, crear unidades/estados enum o añadir otra nulabilidad a received_at. No se crea ninguna migración 0010 en esta fase: número y DDL se decidirán contra el esquema vigente al implementar. 0006–0009 se reutilizan para el catálogo real; no se alteran para acomodar agrupaciones documentales o desconocidos del archivo.

## 12. Ejemplos ficticios de aceptación

Referencias H-C1/H-S1/H-I1/H-R1 son inventadas; 2035 y las identificaciones de ceros siguientes son marcadores sintéticos, no datos del lote ni altas de personas.

| Ejemplo | Representación esperada |
| --- | --- |
| H-S1.unidad = «Salida general (mantenimiento, colaboración en oficinas, ferias)» | Literal confirmado conservado; unidad operativa null y acceso sin clasificar, nunca unidad nueva o alias. |
| H-I1.identificación = `000000000001` | Texto de doce dígitos; match no comprobado, volunteer_id null. Tras lookup autorizado ausente → bloqueo de aplicación, sin truncar ni alta. |
| H-I1.recibida_en = vacío | raw vacío, instante null, precisión desconocida. importado_en técnico no se usa como recepción. |
| H-I1.estado = vacío y H-R1 responsable = H-I1 | Relación de responsabilidad histórica válida dentro de H-S1, sin assigned70 ni confirmación operativa. |
| H-R1 y H-R2: misma H-S1, responsables H-I1/H-I2 | Dos informes conservados; no dos copias de la participación H-I1 ni un único 70 impuesto. |
| H-S1: 2035-06-10/12; H-I1: 2035-06-09/13, respaldo documental | Ambos periodos intactos; no recorte ni flexible=true. |
| Observación de 700 caracteres y varias líneas | `raw` y texto archivístico íntegros; no truncamiento a 500. |
| Lugar «Área ficticia A — Parque ficticio B — Sector ficticio C» | Tres candidatos; vínculo terminal revisable, no fichas creadas. |
| Lugar convocado anterior; informe visitó «Sector ficticio D» | Dos campos/rutas independientes con sus pruebas y decisiones. |
| Un día sin hora en evidencia | Fecha de día + precisión, sin timestamp inventado a medianoche. |

## 13. Plan de implementación y puntos de autorización

| Etapa futura | Alcance mínimo | Se cierra cuando |
| --- | --- | --- |
| 3 — Contratos/revisión local ampliada | Modelos puros de archivo y anexo de lugares, perfiles/identidades, pruebas sintéticas; no DB o apply | Repetición determinista, raw/precision conservados, rutas/conflictos visibles, reserva fuera, `aplicable=false`, barreras IO. |
| 4 — Esquema y aplicación local aislada | Nueva migración, repositorios específicos, permisos y escritor en PostgreSQL desechable, proveedores bloqueados | Cero/compatibilidad/repetición, FKs/versiones/rollback/concurrencia, ausencia de efectos y recuperación probadas; ninguna beta. |
| 5 — Comparación de destino de solo lectura | Solo con autorización independiente, snapshot mínimo de esquema/padrón/catalogue/marcas y dependencias | Correspondencias exactas, conflictos/duplicados, versión real y plan concreto revisable; aún sin escrituras. |
| 6 — Revisión del plan y catálogo | Usuario decide lugares/estado/tipos/correspondencias y selección, acceso histórico y diferencias | Hashes/alcance/destino/efectos documentados; autorización explícita del plan de catálogo y del plan de archivo. |
| 7 — Aplicación real | Solo cuando se autorice el plan concreto, con respaldo/recuperación y revalidación | Conteos/relaciones/idempotencia/efectos comprobados, sin modificar padrón/pólizas/asistencia salvo autorización separada inexistente hoy. |
| Lecturas de producto | Trayectoria/informes/estadísticas históricas por necesidades aprobadas | UI/DTO/permisos/deduplicación verificados; no requisito para inventar datos al almacenar archivo. |

El diseño de comparación está descrito, pero la comparación **no** se ejecutó. La siguiente autorización de implementación no debe englobar automáticamente comparación remota, creación de catálogo real o carga final.

## 14. Decisiones pendientes y comprobaciones realizadas

**Propuestas técnicas reversibles:** separación archivística; origen textual estable existente; revisiones inmutables por lote; anexo de lugares fuera de fuente; relaciones revisadas y proyecciones mínimas. La elección física de tablas/índices y aislamiento SQL se verifica en etapa local posterior, sin generalización anticipada.

**Decisiones del usuario/institucionales:** aprobar la representación archivística frente a necesitar operaciones vivas; quién lee/aplica historia y cómo se asigna alcance de unidad sin correspondencia; resolver candidatos de Lugares (tipo/activo/agrupación/ruta parcial) y autorizar su creación si procede; retención y audiencias de textos sensibles. No requieren reconfirmar los desconocidos/periodos/estados equivalentes ya decididos.

**Evidencia futura de destino:** esquema/defaults/triggers/jobs y permisos efectivos, catálogo/aliases/estados/versiones, correspondencias del padrón, importaciones previas/marcas y recuperación. No asumir que las 35 tablas o catálogo vacío de una publicación anterior describen el destino actual.

**Comprobado en esta fase:** revisión estática de documentación/código; diccionario/decisiones y contradicciones de alcance identificadas; ejemplos ficticios y referencias revisadas. Se activó scripts/local-env.zsh (Node 26.13.1, npm 11.7.0, PostgreSQL local fijado 18.7 sin arrancarlo). Se compararon hashes de los 106 archivos fuente antes/después del tramo de diseño: [registro documental](verificacion-diseno-historico.json). Esa comparación demuestra que no cambiaron durante la comprobación, no autenticidad institucional ni nueva validación del lote contra destino.

No se ejecutaron unitarias, contratos, build, CUA o pruebas de persistencia: no hay implementación nueva que verificar. No se reejecutó el revisor/importador para producir evidencia. No se modificaron código funcional, fuentes, base, permisos, proveedores o publicación. **Diseño documental entregado; importación y comparación siguen pendientes; `aplicable=false`.**
