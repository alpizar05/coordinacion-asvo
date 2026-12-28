# Reevaluación del paquete CSV y el importador actual

## Dictamen

Los CSV son estructuralmente correctos para **revisar el subconjunto principal**, pero el plan actual **no es una migración completa de todo el historial conservado**. Se requiere actualizar la cobertura y los anexos/contratos del importador antes de plantear esa migración. No es necesario rehacer las conciliaciones ni llenar desconocidos para forzar el modelo operativo.

Esta auditoría solo leyó archivos locales y ejecutó el revisor puro bajo barrera de red/escritores. No consultó base, ejecutó SQL, modificó fuentes, importó o publicó.

## Comprobaciones actuales

El revisor ampliado pasó con encabezados/BOM/CSV multilineal, integridad y relaciones principales válidas: 135 convocatorias, 142 salidas, 531 inscripciones, 139 informes, 2132 revisiones, cero asistencia/fotos. Reserva: 398 inscripciones y 898 revisiones. Los 106 archivos permanecen intactos. Salida privada: `.local-postgres/reviews/csv-migration-reevaluation-2026-12-28/`, incluidos los siete artefactos ampliados y `coverage.json`. `aplicable=false`.

El inventario auxiliar de 464 inscripciones contiene 398 referencias de reserva, 65 del principal y un antecedente excluido explícitamente (`ANTECEDENTE_DE_196_NO_MIGRAR_INDEPENDIENTE`). No contar ese antecedente como pérdida ni crear otra inscripción. Las 398 reservas están cubiertas por el inventario; ninguna tiene salida_ref. 394 tienen texto no vacío en lugar y cuatro no: **esto no equivale a 394 lugares físicos identificados**, porque hay textos como sitio/lugar no indicado.

Existen 45 literales distintos de lugar en reserva. Dieciséis no aparecen literalmente en salidas.lugar del principal; no equivalen a dieciséis sitios nuevos, porque incluyen rutas de antecesores y marcadores desconocidos. Entre los sitios omitidos por alcance figuran Sector Murciélago, Robles-Kaufman, Barra Honda, Lomas de Barbudal, Lorne Ross Ashley, Cerro Rayo y Maquenque. Ninguna presencia en reserva autoriza crear una salida.

## Hallazgos

| Hallazgo | Evidencia y consecuencia | Actualización necesaria |
| --- | --- | --- |
| Principal no equivale al paquete completo | El plan/asvo_history solo toma los registros principales; reserva conserva conteos/referencias, no incorpora sus fichas documentales completas. | Mostrar alcance principal/reserva explícitamente y definir su conservación archivística independiente si se quiere migrar también la reserva. Mantener su exclusión operativa vigente hasta autorización nueva. |
| Lugar asignado de inscripción fuera del CSV canónico | inscripciones.csv no incluye lugar/otro; el inventario auxiliar sí los conserva para el grupo de 464. | Anexo normalizado de asignaciones por inscripción y ámbito, con fuente/evidencia, sin agregar columnas a un contrato v1 rígido. Verificar cobertura del resto de las inscripciones contra fuentes disponibles; no asumir que el inventario de 464 cubre las 929. |
| Anexo de Lugares limitado al principal | El generador recorre convocatorias.lugar, salidas.lugar e informes.lugar_visitado; omite asignaciones de inscripción de reserva. | Inventariar lugares asignados de ambos ámbitos, manteniendo separadas elegibilidad de ficha, correspondencia y pertenencia al principal. |
| Casos Murciélago/Robles | Hay **7** referencias del inventario asignadas a Sector Murciélago y **28** a Robles-Kaufman, todas en reserva. | Corregir el diagnóstico de ausencia de asignación. Sector Murciélago: ACG → Santa Rosa, distinto del archipiélago. Robles se incluye por sus asignaciones directas en esos registros; hospedaje de Tortufest no cambia su destino Pueblo de Tortuguero. |
| Multiplicidad aún en anexo complementario | Hay soporte local de varios destinos y pares archivísticos múltiples; el contrato PlacesReview v1 sigue singular y el anexo conciliado usa otro contrato documental sin UUID. | Integrar explícitamente targets múltiples revisados en la frontera de revisión/aplicación. No pasar v2 por v1 ni deducir separaciones por puntuación. |
| Reserva resuelta no significa salida vinculada | Las revisiones pueden estar resueltas por la decisión de reservar; salida_ref permanece vacío. | Separar decisión cerrada de alcance, dato histórico conocido y relación inexistente. No reabrir por defecto, pero tampoco declarar listo para incorporar operativamente. |
| Representación local no equivale a importador real habilitado | 0010/0011 y escritor archivístico se verificaron solo en bases desechables; escritor rechaza remoto. | Adaptador real, migraciones/privilegios/backups y revisión autorizados en etapa separada. No saltar guards ni usar el importador DEMO. |
| Documentos de origen describen código anterior | PENDIENTES-QUE-IMPIDEN-IMPORTAR todavía describe solo el JSON DEMO y falta de soporte histórico. | Añadir informe actualizado de compatibilidad sin editar la evidencia original. No tratar como pendientes implementaciones locales ya resueltas. |

## Criterios que se conservan

- Identificación textual exacta; personas/pólizas sin cambios ni fusiones.
- Cipancí y Zona Protectora Abangares independientes bajo ACAT; destinos múltiples sin dividir salidas.
- Actividad Humane World for Animals separada de Tortuguero pueblo; literal de unidad y desconocidos conservados.
- Solo asignaciones directas de lugar; no agregar destinos por relatos de hospedaje, comparaciones, comidas o menciones incidentales. Un mismo sitio puede ser asignado en un registro y solo alojamiento en otro: la decisión es por registro/rol, no una exclusión global por nombre.
- Sin inferir agrupación por proximidad, lugar, persona o fecha; sin asistencia, recepción, cupos o estados inventados.
- Reserva cerrada fuera del principal; no promover 398 registros ni crear 398 salidas automáticamente.

## Plan mínimo recomendado

1. **Sin tocar los siete CSV**, generar anexo de asignaciones con inscripción_ref, ámbito, literal asignado, campo otro original cuando exista, referencia de evidencia y decisión; balance y cobertura contra principal/reserva. Distinguir desconocidos de rutas reales. Usar el inventario auxiliar como evidencia, no como instrucciones ejecutables ni sustituto de todos los originales.
2. Actualizar el revisor para presentar dos coberturas: historia principal lista para revisión y documentos reservados no aplicables. Generar jerarquía de lugares asignados con procedencia de ambos conjuntos y multiplicidad explícita, sin convertir hospedajes narrativos en destinos.
3. Si el objetivo es trasladar toda la historia, diseñar la conservación archivística de la reserva sin salida_ref obligatoria, aislada de operaciones/participaciones acreditadas. Requiere nueva decisión de alcance, manteniendo la reserva operativa. Si solo se quiere el principal, documentar exactamente las exclusiones y preservar la reserva fuera de la base.
4. Probar contratos/versiones y persistencia ficticia; después presentar un nuevo plan completo y pedir autorización específica para cualquier cambio real.

No modificar encabezados en sitio: el parser exige encabezados exactos y el paquete está ligado a manifiesto/huellas. Si se decide ampliar CSV canónicos, debe ser una versión nueva del paquete y del contrato, con compatibilidad y manifiesto renovados, conservando los originales. La opción mínima recomendada es el anexo versionado.

## Decisión que necesita el usuario

Definir si «migración final» debe incorporar también la reserva **como documentos históricos no vinculados**, o si se mantendrá fuera de la base y solo se migrará el principal. Esto es distinto de autorizar convertirla en inscripciones operativas. Ninguna actualización propuesta se implementó por esta auditoría.

## Decisión e implementación posteriores

El usuario eligió toda la historia, incluida reserva como documentos sin salidas inventadas. [Revisor y anexo completos implementados](revision-historia-completa.md). Ya no está pendiente elegir ese alcance ni implementar la primera revisión de archivos; siguen pendientes persistencia documental, cobertura original faltante y habilitación/aplicación real autorizadas.
