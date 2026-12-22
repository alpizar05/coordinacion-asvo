# Importación ampliada de personas voluntarias y pólizas

Implementación preparada y probada localmente; publicación y migración 0005 autorizadas posteriormente. La carga real continúa pendiente de autorización. No se importó el adjunto a ninguna base. Se revisó el ZIP en memoria, incluidos instrucciones, revisión y exclusiones; no se copiaron sus datos personales al repositorio.

## Fuente y alcance

El paquete contiene una base completa de **199 personas**, un CSV básico de **194**, **cinco reservas de inclusión**, **dos exclusiones confirmadas**, **dos fechas originales por confirmar** y **un correo contradictorio**. La base completa mantiene ambos apellidos separados; el CSV básico reúne ambos en primer_apellido. Para la migración ampliada corresponde usar **Base completa de personas voluntarias.csv**, acompañado de **Datos y personas por revisar.csv** y **Personas excluidas.csv**. El ZIP no se carga directamente: seleccionar los tres CSV extraídos en el equipo de la persona administradora.

El parseo de los datos originales se ejecutó únicamente en memoria: 199 filas válidas de formato, ocho filas con revisión, 197 referencias con número de póliza y dos fechas originales sin fecha de nacimiento aplicable. “Válida” no significa aprobada para importar: los cinco registros reservados y demás revisiones quedan sin selección automática. Las dos exclusiones no están en la base completa; el archivo complementario bloquea su eventual incorporación accidental a otro CSV.

No hay coincidencias por nombres, correo ni teléfonos. Las cuatro identidades indicadas en las instrucciones conservan su identificación independiente. Teléfonos y correos compartidos nunca unen personas. La declaración confirmada de ausencia de póliza se conserva como declaración, sin inventar una póliza, cobertura o pago.

## Plantillas UTF-8

- [Personas: plantilla ampliada ficticia](../public/plantilla-importacion-voluntariado.csv).
- [Revisiones: plantilla ficticia](../public/plantilla-revision-voluntariado.csv).
- [Exclusiones: plantilla ficticia](../public/plantilla-exclusiones-voluntariado.csv).

Las plantillas solo contienen ejemplos ficticios con correos .test. Cada archivo admite hasta 150 KB, BOM UTF-8 opcional, coma y encabezados únicos. No abrir identificaciones ni números de póliza como números en una hoja de cálculo: conservar ceros iniciales y texto. Se mantiene el CSV básico `identificacion,nombre,primer_apellido,correo` y el de pólizas `identificacion,tipo,numero`.

| Columna ampliada | Tratamiento |
| --- | --- |
| identificacion | Texto normalizado: mayúsculas, sin espacios ni guiones. Única clave de coincidencia. Duplicados del archivo bloquean todas sus filas; múltiples fichas existentes con la misma identificación normalizada son conflicto. No se fusionan ni renumeran registros existentes |
| nombre / primer_apellido / segundo_apellido | Nombres y apellidos separados. El CSV básico continúa admitido, pero se bloquea la combinación de ambos apellidos cuando duplicaría un segundo apellido ya separado; corregir el archivo, no inferir una división |
| correo | Opcional; vacío no borra por defecto. Si el archivo de revisión declara alternativas contradictorias no se propone cambiarlo |
| telefono | Teléfono principal en whatsapp existente. Se conserva + y 7–15 dígitos; se retiran espacios/paréntesis/guiones, sin deducir país |
| telefonos_adicionales | Lista separada por `;` o `|`, sin duplicados normalizados ni repetición del principal. Se almacena en additional_phones. Si una selección parcial generase repetición con el principal, el servidor exige revisarla |
| fecha_nacimiento | Solo fecha real AAAA-MM-DD; se rechazan desbordes del calendario. Una revisión de este campo impide aplicarlo, aun si viene una fecha ISO |
| fecha_nacimiento_original | Evidencia original, nunca conversión automática en birth. Queda en import_metadata |
| numero_poliza | Número como texto; para varios, separar por `;` o `|`. Se agrega solo si esa persona no tiene ya el mismo número. No duplica una póliza existente verificada o pendiente. Las declaraciones y fuentes adicionales se conservan sin duplicación en import_metadata.policy_claims, incluso si el número ya existía; no sobrescriben la fuente de verificación de la póliza |
| tipo / situacion_poliza / fuentes | Tipo si fue suministrado; de lo contrario “Por confirmar”. Situación declarada y fuente, sin certificar vigencia |
| telefono_original / monto_poliza_2026_registrado / observaciones / estado_migracion | Evidencia en import_metadata; monto solo histórico, no pago ni cobertura. El estado distinto de lista_para_revision obliga a revisión manual |

`nombre_completo` y `genero` del paquete no sustituyen nombres separados ni se importan a campos operativos en esta etapa. No se inventa un campo de género ni se sobrescribe información médica o de emergencia. La evidencia original del ZIP permanece bajo custodia institucional.

## Revisar antes de guardar

1. Ingresar como Administración; Coordinación conserva sus permisos existentes.
2. En Administración → importación, cargar primero los CSV de revisión y exclusiones. La base con estado_migracion exige ambos complementos.
3. Seleccionar la base completa y previsualizar. Esta operación solo hace SELECT; no escribe fichas, lotes, pólizas ni auditoría.
4. Revisar estados: Alta, Sin cambios, Modificación, Revisión requerida, Conflicto/inválida y Excluida. Cada cambio muestra actual, propuesto y fuente.
5. Elegir filas y campos. Coincidencias existentes, revisiones y vacíos requieren selección manual. Las exclusiones están deshabilitadas. Las cinco reservas solo pueden seleccionarse deliberadamente después de resolver su inclusión; el importador no asume una baja por retiro de Google Contactos.
6. Los campos vacíos que borrarían datos existentes muestran **ELIMINAR** y están desmarcados. Seleccionarlos explícitamente y confirmar es la única vía para aplicarlos. Retirar teléfonos previos de una lista también exige esa selección explícita.
7. Continuar a confirmación, comprobar la lista de campos, marcar confirmación y aplicar. Cambiar filas o campos invalida la casilla de confirmación. Volver a previsualizar si cambió el registro; no repetir ciegamente un archivo con conflictos.

Los datos originales dudosos de nacimiento requieren corregir la fuente y retirar la revisión correspondiente con respaldo; nunca asignar un año supuesto. El correo contradictorio permanece sin propuesta de cambio. Si la declaración “sin póliza” contradice un historial existente, se muestra revisión; no se elimina ese historial ni se altera una cobertura verificada automáticamente.

## Esquema, concurrencia y auditoría

**Migración nueva 0005_registry_import_details**, aditiva/transaccional:

- volunteers.additional_phones, policy_declaration e import_metadata; valores existentes intactos.
- policies.reported_status; no cambia starts, ends, verified_at ni verified_by.
- registry_import_batches: identificador de lote, usuario, hash del archivo y recibo único del intento.
- registry_import_changes: por lote/persona/fila/campo, valores anterior y nuevo JSON, incluida eliminación explícita, y fuente. La auditoría existente enlaza el lote y campos modificados.

La firma HMAC enlaza el archivo, complementos y snapshots de fichas/pólizas. Se revalidan en el servidor permisos de Administración, selección, campos permitidos y confirmación. El importador usa bloqueo asesor transaccional, bloquea fichas en orden y vuelve a comprobar snapshots. Cambios posteriores al preview devuelven conflicto sin aplicar. Los reintentos del mismo intento confirmado reciben el recibo existente; una previsualización nueva de datos iguales no vuelve a crear fichas, teléfonos ni pólizas. No se emiten correos, recordatorios ni notificaciones.

La normalización y detección de identidades existentes se hace dentro del importador. La migración conserva el índice único histórico sobre identificación textual y no instala un índice normalizado que pueda fallar sobre conflictos antiguos desconocidos. Escrituras SQL externas que omitan este servicio no quedan cubiertas por su serialización; cualquier saneamiento institucional de duplicados requiere revisión separada.

No se modificaron 0001–0004 ni checksums aplicados. Antes de usar este código sobre cualquier destino debe revisarse el plan y aplicar 0005 explícitamente. Durante la implementación no se ejecutó sobre la base local persistente ni sobre beta/producción. **Posteriormente el usuario autorizó publicar y aplicar únicamente 0005 en Neon; ver el registro siguiente. La importación real sigue sin autorizarse ni ejecutarse.** Las tablas de auditoría contienen datos personales: aplicar su acceso administrativo y política de retención institucional; esta etapa no programa eliminación ni expone una API pública.

## Pruebas y límites

Con `source scripts/local-env.zsh`: Node 26.13.1/npm 11.7.0, PostgreSQL 18.7 desechable y red/proveedores bloqueados.

- 112 unitarias: duplicados normalizados en todas las filas, nombres separados, teléfonos internacionales/deduplicación, calendario, póliza contradictoria, ausencia confirmada de póliza y bloqueo de fechas originales dudosas.
- Integración extended-registry: preview sin escrituras, selección por campo, vacíos preservados y eliminación explícita auditada, nuevos apellidos/teléfonos, varias pólizas sin vigencia/verificación, cuatro identidades distintas con contacto igual, cinco reservas/dos exclusiones, evidencia de nacimiento, snapshots obsoletos, campos falsificados, mismo intento concurrente y reintentos sin duplicación; cero correo.
- Regresión registry-forms y autorización: compatibilidad básica, CSV LF/CRLF, confirmación, permisos reales de las acciones con usuarios ficticios y rollback.
- schema-migrations: base vacía, adopción compatible/incompatible, ejecución repetida, checksum alterado, fallo intermedio y concurrente. Preserva columnas antiguas, teléfonos/nacimiento/apellidos, póliza verificada, auditoría, correo y enlaces de una base ficticia anterior; las nuevas columnas reciben defaults vacíos.
- Tipos, lint, contratos y ocho controles CI locales correctos. Build Webpack aislado, HTTP/cabeceras y rechazo de imports de servidor desde cliente correctos. La comprobación visual desktop/celular con navegador no se presenta como ejecutada por estas pruebas.

Ejecutores reproducibles:

```sh
source scripts/local-env.zsh
node scripts/ci/check-runtime.mjs
npm run test:unit
node tests/registry-import/run-local.mjs
npm run ci:typecheck
npm run lint
npm run test:contracts
```

run-local inicia un clúster nuevo en 55532, comprueba versión/directorio y ejecuta cada grupo en otra base desechable; finalmente retira bases y clúster. No lee dotenv de proveedores ni el ZIP real. La primera ejecución requirió permiso fuera del sandbox por memoria compartida de PostgreSQL. Durante el desarrollo se corrigieron firma de saltos de línea y serialización de null JSON, cubiertos por los reintentos y auditoría. No se debilitó la prueba de seguridad para evitarlos.

## Decisiones pendientes para la carga real

- Confirmar inclusión de las cinco personas reservadas.
- Aportar respaldo para las dos fechas de nacimiento originales y resolver el correo contradictorio.
- Revisar diferencias con el padrón vigente de cada ficha: no se consultó la base real, por lo que no se afirma ausencia de conflictos allí.
- Confirmar tipo, vigencia/cobertura y fuente de cada póliza por el flujo de verificación; número y monto histórico no bastan.
- Autorizar migración del destino y aplicación del lote real después de revisar sus filas/campos. Mantener la ausencia confirmada de póliza y las cuatro identidades separadas indicadas en el paquete.

## Aplicación autorizada de 0005 en Neon

Se consultó el plan de solo lectura: 0001–0004 aplicadas con checksum correcto y únicamente 0005 pendiente. Antes de escribir se guardó un respaldo lógico privado de volunteers y policies, con todas sus columnas anteriores y el plan, usando la conexión TLS existente y una transacción de lectura consistente. El pg_dump local no tiene soporte SSL, por lo que no se usó para el respaldo remoto ni se redujo la protección de la conexión.

El ejecutor numerado aplicó exclusivamente **0005_registry_import_details**, checksum `324b42e56d74949d6751b5562bfe31d628a5d0bd5cef1d12817a2d5815e80bfc`. Verificación posterior: **200 personas y 199 pólizas**, hashes agregados de todas las columnas anteriores idénticos antes/después, defaults nuevos vacíos, **0 registry_import_batches**, **0 registry_import_changes** y **0 migraciones pendientes**. No se ejecutó ningún importador, seed o transformación histórica ni se llamó a Graph.

Respaldo y comprobación posteriores bajo `.local-postgres/backups/migration-0005-2026-12-22T18-51-12-569Z/`, fuera de Git. Es un respaldo lógico de las tablas afectadas, no una copia completa del clúster ni una prueba de restauración. Contiene datos personales: no publicarlo. La autorización no incluye la carga del ZIP ni resolver sus decisiones institucionales.
