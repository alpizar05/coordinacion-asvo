# Anexo de correspondencias conciliadas de Lugares

Revisión local posterior al soporte de múltiples destinos. **Sin consulta/escritura de base, importación o publicación.** Los 106 archivos del consolidado permanecen intactos, verificados mediante manifiesto y huellas antes/después. El anexo sustituye la propuesta mecánica anterior para la revisión documental, no los CSV originales ni sus decisiones cerradas.

## Resultado

| Medida | Resultado |
| --- | ---: |
| Nodos documentales candidatos antes / después | 77 / 76 |
| Correspondencias originales preservadas | 416 |
| Vínculos terminales propuestos | 434 |
| Destinos terminales documentales distintos | 49 |
| Correspondencias ajustadas mediante decisión confirmada | 24 |
| Correspondencias con varios destinos | 12 |
| Rutas sin destino representable en este anexo | 0 |

Estos números no significan 76 altas aprobadas ni 49 lugares físicos verificados. Incluyen antecesores, contexto geográfico y una agrupación pendiente de clasificación. Todos los UUID siguen vacíos y `aplicable=false`. La última instantánea del destino es la del 28/12/2026 a las 01:05 UTC; **no se volvió a consultar la base**.

## Decisiones incorporadas

- **Cipancí → ACAT:** tres correspondencias; desaparece el candidato padre que combinaba dos áreas. Se conserva el literal fuente completo como evidencia.
- **Tortuguero pueblo:** nueve correspondencias con Humane World for Animals se vinculan al mismo candidato que las tres que ya decían Limón → Pococí → Pueblo de Tortuguero. La actividad se conserva en metadatos separados, sin ficha propia y sin unir el pueblo con el parque nacional.
- **Prusia y Cráteres:** nueve correspondencias pasan de un terminal compuesto a dos terminales hermanos bajo Irazú. No se fusionan las salidas existentes entre sí ni se crean otras; no se asignan personas a sectores ni se acredita asistencia.
- **Cuatro centros de Quepos:** tres correspondencias (convocatoria, salida e informe) tienen cuatro destinos. El campo `acciones` de `INF-0E16FEF08ACB64ED` documenta los nombres completos: Centro Educativo Finca La Mona, Centro Educativo Finca Marítima, Centro Educativo El Pasito y Centro Educativo El Silencio. La decisión de Quepos ya conserva una sola salida y periodo. No hace falta solicitar de nuevo estos nombres ni confirmar que fue una misma gira.

La lectura de relatos se limita a precisar la evidencia de estos casos. Hoteles, sitios de alimentación, apoyos u otras menciones incidentales de los relatos siguen en sus originales: no se convierten automáticamente en destinos de actividad, fichas, itinerarios o nuevos periodos de participación.

## Jerarquía corregida

La sangría representa el padre documental propuesto; números de lectura, no identificadores de base. «Cráteres» conserva ese nombre documentado; no se presenta una denominación oficial nueva. La clasificación y el estado de las fichas siguen sin aprobar.

```text
01 Área de Conservación Arenal Huetar Norte
  02 Oficina administrativa en Pital
  03 Parque Nacional del Agua Juan Castro Blanco
    04 Sector Volcán Viejo
  05 Parque Nacional Volcán Arenal
  06 Refugio Nacional de Vida Silvestre Mixto Caño Negro
07 Área de Conservación Arenal Tempisque
  08 Parque Nacional Palo Verde
  09 Parque Nacional Volcán Tenorio
  10 Refugio Nacional de Vida Silvestre Cipancí
  11 Zona Protectora Abangares
    12 Sitio: Finca Experimental Cerritos
13 Área de Conservación Central
  14 Monumento Nacional Guayabo
  15 Parque Nacional Braulio Carrillo
    16 Sector Volcán Barva
  17 Parque Nacional La Cangreja
  18 Parque Nacional Los Quetzales
  19 Parque Nacional Volcán Irazú
    20 Cráteres
    21 Sector Prusia
  22 Parque Nacional Volcán Poás
  23 Parque Nacional Volcán Turrialba
  24 Reserva Forestal Grecia
    25 Sector Bosque del Niño
26 Área de Conservación Guanacaste
  27 Parque Nacional Guanacaste
    28 Sector Pocosol
  29 Parque Nacional Rincón de la Vieja
    30 Sector Las Pailas
  31 Parque Nacional Santa Rosa
    32 Sector Marino, Archipiélago Islas Murciélago
  33 Refugio Nacional de Vida Silvestre Bahía Junquillal
34 Área de Conservación La Amistad Caribe
  35 Parque Nacional Cahuita
    36 Sector Puerto Vargas
  37 Refugio Nacional de Vida Silvestre Mixto Gandoca-Manzanillo
  38 Reserva Biológica Hitoy Cerere
39 Área de Conservación La Amistad Pacífico
  40 Parque Nacional Chirripó
  41 Parque Nacional Tapantí Macizo de la Muerte
42 Área de Conservación Osa
  43 Parque Nacional Corcovado
    44 Sector La Leona
    45 Sector San Pedrillo
    46 Sector Sirena
47 Área de Conservación Pacífico Central
  48 Parque Nacional Carara
49 Área de Conservación Tempisque
  50 Refugio Nacional de Vida Silvestre Privado Karen Mogensen
51 Área de Conservación Tortuguero
  52 Parque Nacional Tortuguero
53 Cartago
  54 Oreamuno
    55 Escuela San Pablo
    56 San Juan de Chicuá
57 Estaciones de Conservacion de ASVO
  58 La Estación de Conservación de Tortugas Marinas en Playa Buena Vista
  59 La Estación de Conservación e Investigación de Tortugas Marinas en Playa Montezuma
60 Limón
  61 Pococí
    62 Pueblo de Tortuguero
63 Parque Municipal Centenario, Guadalupe, Goicoechea
64 Puntarenas
  65 Quepos
    66 Centro Educativo El Pasito
    67 Centro Educativo El Silencio
    68 Centro Educativo Finca La Mona
    69 Centro Educativo Finca Marítima
70 San José
  71 Alajuelita
    72 Centro de Educación Salesiana Don Bosco
  73 Montes de Oca
    74 Universidad de Costa Rica, Ciudad Universitaria Rodrigo Facio Brenes, San Pedro
  75 Moravia
    76 Instituto de Psicopedagogía Integral y Colegio Isaac Martin
```

## Solo pendientes reales antes de crear/vincular fichas

| Seguimiento | Decisión pendiente | Qué ya está cerrado |
| --- | --- | --- |
| CAT_GEOGRAFIA | Definir si los 11 niveles de provincia/cantón/localidad se crearán como fichas padre o se conservarán como contexto de ubicación. | Nombres y rutas documentales. No es una duda sobre la salida o visita. |
| CAT_ESTACIONES | Definir si «Estaciones de Conservacion de ASVO» es agrupación organizativa o lugar padre de catálogo. | Buena Vista y Montezuma son sitios diferenciados; no se pide reconfirmar sus salidas. |
| CAT_SEDE_EDUCATIVA | Aclarar si Instituto de Psicopedagogía Integral y Colegio Isaac Martin comparten sede, antes de crear dos fichas independientes o fusionarlas como identidad física. | Una salida y su literal conjunto conservados. Hasta resolverlo, el candidato permanece documental. |
| CAT_ALTAS | Aprobar qué fichas crear, su tipo y estado activo/inactivo. La actividad de 2026 no prueba vigencia actual. | Hechos históricos conciliados; no es una nueva revisión de cupos, estados, responsables o participaciones. |

Los 11 nodos geográficos son Cartago, Oreamuno, San Juan de Chicuá, Limón, Pococí, Puntarenas, Quepos, San José, Alajuelita, Montes de Oca y Moravia. Esta identificación no valida límites geográficos externos ni crea un tipo nuevo del catálogo.

No se vuelven a pedir: padre de Cipancí, actividad de Humane World for Animals, identidad documental de Tortuguero pueblo, multiplicidad de Prusia/Cráteres o los cuatro centros. Direcciones exactas, coordenadas, contactos y fotos no son requisitos de esta representación y no se convierten en bloqueos ficticios.

Se conservan los nombres «Parque Municipal Centenario, Guadalupe, Goicoechea» y «Sector Marino, Archipiélago Islas Murciélago» sin dividir por comas: una coma no autoriza nuevas fichas o destinos. La división o normalización voluntaria de esos nombres sería una decisión posterior de catálogo, no una conciliación histórica pendiente.

## Artefactos, contrato y reproducción

[Decisiones explícitas versionadas](anexos/decisiones-lugares-2026.json), ligadas a la huella exacta del paquete y a [las aclaraciones del usuario](decisiones-lugares-historicos.md). La función pura `reconcilePlaceAnnex` aplica únicamente coincidencias literales expresamente enumeradas; no divide por punto y coma, conjunciones o semejanza de nombres. Rechaza otro paquete, reglas duplicadas/sin uso, destinos repetidos o rutas inválidas.

Artefactos privados finales en `.local-postgres/reviews/historical-places-reconciled-2026-12-28-02/`:

- `anexo.json`: nodos/correspondencias, originales, decisiones, actividad y varios terminales sin UUID.
- `correspondencias.csv`: 434 vínculos, con campo/registro/original/ruta y evidencia; no filas de importación.
- `jerarquia.txt`, `pendientes.json` y `resumen.md`.

La carpeta `...-01` es un borrador previo a recuperar los nombres completos de centros del campo acciones; queda sustituida por `...-02`. No usarla como anexo final. La comparación de destino anterior conserva su evidencia fechada y tampoco se sobrescribe.

Este anexo tiene contrato documental propio `asvo-reconciled-place-annex-v1`: no se hace pasar por `PlacesReview` v1, cuyo `terminalCandidateRef` es singular. Conserva referencias de correspondencia e identidades estables por ruta y admite `targets[]`. No altera el revisor original, los cuatro/siete artefactos anteriores ni el escritor local. La asociación archivística múltiple ya implementada recibe pares explícitos correspondencia/UUID; la conversión de estos candidatos a esos pares necesita revisión y fichas existentes. No existe resolución automática de UUID ni un comando de aplicación del anexo.

```zsh
source scripts/local-env.zsh
node --import ./tests/historical-review/deny-external.mjs scripts/reconcile-historical-places.mjs \
  --input '../outputs/migracion-final-asvo-2026/consolidado' \
  --decisions docs/anexos/decisiones-lugares-2026.json \
  --output '.local-postgres/reviews/historical-places-reconciled-NUEVA' \
  --namespace asvo-historico-2026
```

La salida debe ser nueva, fuera del lote y bajo un padre existente. Sin `.env`, credenciales, red, SQL, migrador, DEMO o escritor archivístico. La barrera de imports permite solo este comando, el revisor original y sus módulos puros; PostgreSQL/servicios siguen prohibidos. JSON/CSV privados, modo 0600 y directorio 0700; CSV neutraliza fórmulas.

## Verificación

- 178 unitarias correctas; cinco nuevas sobre multiplicidad explícita, originales/identidades, actividad separada, cambio de padre, huella/repetición, reglas inválidas y ausencia de división inferida. Los desconocidos vacíos del fixture permanecen sin destino inventado.
- 12 pruebas de archivos/CLI correctas: incluye ejecución sin DB/red/credenciales, determinismo, privacidad, fuentes intactas, rechazo de aplicar/sobrescribir y limpieza de fixtures.
- TypeScript, lint y formato correctos. Nuevos módulos incluidos en el denominador unitario; no se midió cobertura.
- Comando sobre el lote real ejecutado bajo la barrera de red/imports, sin modificar las 106 fuentes. Todas las cinco reglas tienen uso; cero rutas sin representar en el anexo real.
- No se ejecutaron SQL, integración de persistencia, build, CUA ni comprobaciones remotas: esta etapa solo transforma propuestas/documentación local. No se atribuye persistencia o aprobación de catálogo a las pruebas de archivos.

README y TODO actualizados. Permanecen pendientes autorizaciones de altas, migraciones/aplicación reales, retención/privilegios y controles de infraestructura; esta revisión no los completa.

## Corrección de cobertura: Estación Robles-Kaufman

El usuario señaló que faltaba Robles Kaufmann. Se verificó la decisión cerrada `antecedentes/decisiones/Confirmacion salida Tortufest informe 462.json` (`DEC-B96-462-TORTUFEST`), además de `salidas.csv`, registro `SAL-INF-DA4D43F295CE9263`, campos logística/hospedaje. La decisión confirma **una misma salida**, trabajo en **Pueblo de Tortuguero**, actividad **Apoyo a Tortufest** y alojamiento en **Estación Robles-Kaufman en Tortuguero**, bajo el literal documental «Estaciones de Conservacion de ASVO». No se reabren fechas, solicitudes ni asistencia.

La omisión fue del alcance del anexo: solo recorría `lugar` y `lugar_visitado`; no incorporaba fichas mencionadas en hospedaje. No es un dato faltante del lote ni una conciliación pendiente. La estación debe figurar en un anexo integral de Lugares **con rol de alojamiento**, distinta del lugar de actividad, sin crear otra salida. El padre organizativo documental no prueba que la estación dependa físicamente del pueblo o del Parque Nacional Tortuguero.

Complemento documental, manteniendo pendiente la clasificación del padre ASVO:

```text
Estaciones de Conservacion de ASVO [agrupación documental]
├─ Estación de Playa Buena Vista
├─ Estación de Playa Montezuma
└─ Estación Robles-Kaufman, Tortuguero [alojamiento]
```

Se conserva la grafía original «Robles-Kaufman» como evidencia; el usuario la menciona como «Robles Kaufmann». No se declara ninguna como denominación oficial por deducción.

Los cinco artefactos de la versión `...-02` siguen siendo el anexo de **destinos de actividad**: sus 76 nodos y 434 vínculos no incluyen este complemento. No presentar esos números como inventario exhaustivo de hospedajes u otros lugares logísticos. Falta ampliar el contrato/recorrido de revisión por roles (actividad, visita, hospedaje y apoyos) antes de generar otro anexo integral; no añadir alojamientos al campo de lugar visitado ni generar UUID automáticamente.

Solo se consultaron archivos locales. Sin cambios de base, CSV, importación o publicación.

La [jerarquía integral documental](jerarquia-integral-lugares-documentados.md) muestra el árbol completo de lectura con Robles-Kaufman, KSTR y sitios de alimentación documentados, y separa sitios de patrullaje sin padre confirmado. No reemplaza los artefactos ejecutables por roles todavía pendientes.
