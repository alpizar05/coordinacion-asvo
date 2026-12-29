# Revisión de estados y vínculos de las 398 inscripciones documentales

**Actualización posterior:** este documento conserva el diagnóstico de su etapa. Las confirmadas fueron regularizadas, las canceladas vinculadas o clasificadas como curso y las cuatro de Xinia retiradas de vistas/conteos. Para el seguimiento vigente, ver el [cotejo de anotaciones históricas](estado-anotaciones-historicas.md); no reabrir los pendientes descritos abajo sin considerar esos cierres.

## Alcance y decisiones

Revisión local de archivos, sin SQL, proveedores, importación, cambios en fuentes o publicación. Esta revisión no compara cambios recientes del destino. La verificación de acceso en producción anterior no equivale a esta revisión documental ni modifica estos estados.

- **327 con estado original `completada`:** deben reconocerse como participaciones históricas completadas. La implementación posterior de su presentación/conteo se documenta en [Participaciones históricas completadas](participaciones-historicas-completadas.md); no equivale a 327 salidas distintas ni crea asistencia, días u horas inventados. El estado CSV normalizado `confirmada` oculta actualmente la finalización original cuando el lector prioriza `estado`.
- **56 canceladas:** conservar 44 canceladas por voluntariado y 12 por Coordinación, según la instrucción del usuario.
- **11 confirmadas:** requieren una salida real asociada. Conservar el estado; no convertirlas en completadas ni agruparlas automáticamente.
- **4 sin estado:** revisión individual documentada abajo; participación ya confirmada por Coordinación en el lote, estado operativo original deliberadamente vacío.

## Las 11 confirmadas

Se cotejaron por fila exacta, timestamp e identificación textual con `Solicitudes de salida FINAL.xlsx`, cuya huella coincide con `FUENTES-Y-HUELLAS.json`. Los 11 estados originales son `Confirmada`; lugar y fechas están documentados. El inventario conciliado los clasifica `SIN_SALIDA_DOCUMENTADA`, con `salida_asociada` vacía. Ninguna tiene `salida_ref` en reserva ni duplicado de su referencia en las 531 principales. No existe coincidencia literal de lugar + fechas exactas en las 142 salidas; esto no descarta una estancia flexible u otro periodo, ni autoriza una asociación aproximada.

| Referencia           | Fila fuente | Llegada → regreso       | Destino original                                                                                                                               |
| -------------------- | ----------- | ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| INS-2F1EEE9F017C3F1A | 820         | 2026-12-26 → 2026-12-27 | Área de Conservación La Amistad Caribe — Parque Nacional Cahuita                                                                               |
| INS-97FB5B5D03DFB74E | 821         | 2026-12-26 → 2026-12-27 | Área de Conservación La Amistad Caribe — Parque Nacional Cahuita                                                                               |
| INS-D88052F3857195CB | 843         | 2026-12-27 → 2027-01-03 | Área de Conservación Osa — Parque Nacional Corcovado — Sector San Pedrillo                                                                     |
| INS-2A00FF5D3708BF99 | 873         | 2026-12-27 → 2027-01-03 | Área de Conservación Osa — Parque Nacional Corcovado — Sector San Pedrillo                                                                     |
| INS-39401C6A1A422D43 | 889         | 2026-12-20 → 2026-12-27 | Área de Conservación Guanacaste — Refugio Nacional de Vida Silvestre Bahía Junquillal                                                          |
| INS-008738BA22F27DFD | 900         | 2026-12-27 → 2027-01-03 | Área de Conservación Guanacaste — Parque Nacional Guanacaste — Sector Pocosol                                                                  |
| INS-460F4609FF9076F2 | 901         | 2026-12-27 → 2027-01-03 | Área de Conservación Guanacaste — Parque Nacional Guanacaste — Sector Pocosol                                                                  |
| INS-305D0EA01964E6BD | 902         | 2026-12-28 → 2027-01-03 | Área de Conservación Guanacaste — Parque Nacional Santa Rosa — Sector Marino, Archipiélago Islas Murciélago — Estación Biológica Isla San José |
| INS-008A1837B7E97BDB | 906         | 2026-12-28 → 2027-01-03 | Área de Conservación Guanacaste — Parque Nacional Santa Rosa — Sector Marino, Archipiélago Islas Murciélago — Estación Biológica Isla San José |
| INS-8F963EDBB29433ED | 908         | 2026-12-22 → 2026-12-27 | Área de Conservación Arenal Tempisque — Parque Nacional Volcán Tenorio                                                                         |
| INS-DBE74D2FB501A3BE | 914         | 2026-12-30 → 2027-01-02 | Área de Conservación Central — Parque Nacional La Cangreja                                                                                     |

**Pendiente real:** identificar la referencia de una salida existente o aportar confirmación explícita de la salida real faltante y sus relaciones. La solicitud individual demuestra destino/periodo, pero no determina por sí sola una convocatoria común ni su agrupación. No se crea una salida por persona ni se fusionan registros solo por lugar/fecha. Para confirmar vínculos actuales hace falta un cotejo de destino de solo lectura; no fue ejecutado aquí.

## Cuatro casos sin estado, revisados individualmente

Los cuatro pertenecen a Xinia María Vega Araya. La decisión conciliada `antecedentes/decisiones/Registro historico cuatro jornadas empresariales Xinia 2026.json` confirma expresamente la participación; deja solicitud, informe, salida y estados sin inventar. Se cotejó cada referencia, identificación, llegada y regreso contra esa decisión.

| Referencia                 | Fecha      | Lugar confirmado                             | Evidencia y pendiente real                                                                                                                                           |
| -------------------------- | ---------- | -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| INS-HIS-XINIA-EMP-20260321 | 2026-03-21 | Parque Nacional Los Quetzales                | Participación confirmada previamente por Coordinación. Solicitud/informe originales no localizados; estado operativo no documentado.                                 |
| INS-HIS-XINIA-EMP-20260612 | 2026-06-12 | Parque Nacional Volcán Irazú — Sector Prusia | Participación confirmada previamente por Coordinación. Empresa mencionada: Davivienda. Solicitud/informe originales no localizados; estado operativo no documentado. |
| INS-HIS-XINIA-EMP-20260710 | 2026-07-10 | Simón Bolívar                                | Participación confirmada previamente por Coordinación. Solicitud/informe originales no localizados; estado operativo no documentado.                                 |
| INS-HIS-XINIA-EMP-20260717 | 2026-07-17 | Parque Nacional Volcán Irazú — Sector Prusia | Participación confirmada previamente por Coordinación. Solicitud/informe originales no localizados; estado operativo no documentado.                                 |

No corresponde pedir al usuario que vuelva a confirmar si participó: esa decisión ya existe. Sí queda por definir explícitamente si la presentación de estas cuatro será **«Participación histórica completada por confirmación de Coordinación»**, separada del estado original vacío, y si se obtiene evidencia para vincular una salida. No fabricar informes ni sumar estas participaciones otra vez cuando aparezca un original.

## Evidencia y límites

- 398 registros: 327 completadas originales + 56 canceladas + 11 confirmadas + 4 sin estado.
- 142 salidas y 531 inscripciones principales consultadas en los CSV; ninguna escritura.
- Comprobación de fuentes originales mediante ZIP/XML, sin ejecutar macros ni instalar dependencias.
- Huellas de los seis archivos leídos iguales al finalizar.
- No se ejecutaron pruebas de aplicación: no hubo cambios funcionales. No se modificaron código, base, fuentes, correspondencias o estadísticas de producción.
- Pendiente funcional: representación de finalización histórica y agregados sin duplicar participaciones ni confundirlas con salidas o asistencia acreditada.

### Huellas de las fuentes utilizadas

| Archivo                                                          | SHA-256                                                            |
| ---------------------------------------------------------------- | ------------------------------------------------------------------ |
| inscripciones.csv                                                | `99a7c307af9b6d7f8c35571a5fe61cb0edf1fe9949612b9fea4326983caf1e9a` |
| salidas.csv                                                      | `bc4719b0a14561721ae3b1b96e2dfa61ac5ea0c1beaa94844882e49e84e60994` |
| inscripciones.csv                                                | `cc383b3a72f0288b0bd50ad8b1bec3617c88751c005483fdd998c89a15f5f98a` |
| Revision de las 464 inscripciones.csv                            | `de3fd0fd201bdaee44307d45ca136acf9412b93d063595108d215f254447678e` |
| Registro historico cuatro jornadas empresariales Xinia 2026.json | `3c24874c2b07518c2ef92851ef5dfcc6b3b71eb984c3832d54b6178860313676` |
| Solicitudes de salida FINAL.xlsx                                 | `f8f9fa89366ac0c9a67393c4a0593fa8268c0427759583d74935c2841ee43863` |
