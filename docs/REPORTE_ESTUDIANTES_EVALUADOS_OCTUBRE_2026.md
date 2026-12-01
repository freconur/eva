# Reporte de Estudiantes Evaluados — Octubre 2026

**Fecha de consulta:** 27 de noviembre de 2026  
**Fuente:** Cloud Firestore (`evaluaciones/{idEvaluacion}/estudiantes-evaluados/2026/9/{dniEstudiante}`)  
**Nota técnica:** En Firestore los meses del campo `mesDelExamen` y de la ruta de subcolección están **0-indexados** (`0` = enero, …, `9` = octubre).  
**Cobertura verificada:** Se analizaron los **216** documentos de la colección `evaluaciones`. Se identificaron **22 evaluaciones** de octubre de 2026 (`añoDelExamen: "2026"`, `mesDelExamen: "9"`), y se verificó que ninguna otra evaluación del sistema posee documentos en `estudiantes-evaluados/2026/9`.

---

## 1. Evaluaciones de Primaria (activas, con estudiantes evaluados)

| Evaluación | ID | Grado | Estado (`active`) | Estudiantes evaluados |
| :--- | :--- | :---: | :---: | ---: |
| `2026-1ero-lectura Primaria OCTUBRE 07.10.2026` | `M7SWQ8lrV8gWlf4qf1B3` | 1 | `true` | **11,585** |
| `2026-1ero-Matemática Primaria Octubre 07.10.2026` | `6uqfRD58jDAWHTc0wCxu` | 1 | `true` | **11,469** |
| `2026-2do-Lectura Primaria Octubre 07.10.2026` | `eBKdAveQja5Ty6x15osl` | 2 | `true` | **12,651** |
| `2026-2do-Matemática Primaria Octubre 07.10.2026` | `LAnDWW9HYGP6sjQgTZkL` | 2 | `true` | **12,558** |
| `2026-3ero-Lectura Primaria Octubre 07.10.2026` | `mYjf3eqLo44B1FloWqY8` | 3 | `true` | **12,929** |
| `2026-3ero-Matemática Primaria Octubre 07.10.2026` | `UIau03KX25JO79npqm4j` | 3 | `true` | **12,872** |
| `2026-4to-Lectura Primaria Octubre 07.10.2026` | `ara6OGprLpl5YslxmlUA` | 4 | `true` | **13,554** |
| `2026-4to-Matemática Primaria Octubre 07.10.2026` | `Gz88t5Mmwyp7okPanFPU` | 4 | `true` | **13,456** * |
| `2026-5to-Lectura Primaria Octubre 07.10.2026` | `E2dk2MDQMe8yOzh7dyZK` | 5 | `true` | **14,122** |
| `2026-5to-Matemática Primaria Octubre 07.10.2026` | `YprKsFF06i6WdKFgV6Co` | 5 | `true` | **13,994** |
| `2026-6to-Lectura Primaria Octubre 07.10.2026` | `v51wrayMB3U75eMGzVlt` | 6 | `true` | **14,741** |
| `2026-6to-Matemática Primaria Octubre 07.10.2026` | `y6CFG6XJ5eiBXy1OMN7j` | 6 | `true` | **14,544** |

* **Subtotal Lectura Primaria:** `79,582` evaluaciones registradas
* **Subtotal Matemática Primaria:** `78,893` evaluaciones registradas
* **Total de registros en `estudiantes-evaluados/2026/9`:** **`158,475`** *(suma por evaluación; normalmente cada estudiante rinde tanto Lectura como Matemática).*
* \* *Nota sobre `Gz88t5Mmwyp7okPanFPU` (`4to Matemática`):* además de los `13,456` registros de octubre (`2026/9`), existe `1` documento aislado en `estudiantes-evaluados/2026/2` (mes `2` = marzo, DNI `80762183`).

---

## 2. Evaluaciones de Secundaria (inactivas, sin estudiantes registrados)

Las siguientes 10 evaluaciones de octubre de 2026 figuran con `active: false` y no tienen subcolección `estudiantes-evaluados`:

| Evaluación | ID | Grado | Estado (`active`) | Estudiantes evaluados |
| :--- | :--- | :---: | :---: | ---: |
| `2026-LECTURA-1ERO-SEC 07.10.2026` | `qwkRpiua2HiovyFaw6P2` | 7 | `false` | **0** |
| `2026-MATEMATICA-1ERO-SEC 07.10.2026` | `hpmSCS55MCsWFVAaTHgT` | 7 | `false` | **0** |
| `2026- LECTURA -2DO -SEC 07.10.2026` | `lRRc5BcxRgbYZZZ7K7RU` | 8 | `false` | **0** |
| `2026- MATEMATICA -2DO -SEC 07.10.2026` | `UmGxvU9lEJXG6XXJUPtF` | 8 | `false` | **0** |
| `2026- LECTURA -3ERO-SEC 07.10.2026` | `yBlKmsVxwMM6IkyCm4u7` | 9 | `false` | **0** |
| `2026- MATEMATICA -3ERO-SEC 07.10.2026` | `ECuF12Zu5yNP2ju0x2ZU` | 9 | `false` | **0** |
| `2026- LECTURA -4TO -SEC 07.10.2026` | `tACib5mdnla8LcivF6Kl` | 10 | `false` | **0** |
| `2026- MATEMATICA -4TO-SEC 07.10.2026` | `0LoqeTT9ZLvqY2ZaEpDE` | 10 | `false` | **0** |
| `2026- LECTURA -5TO -SEC 07.10.2026` | `gDSvruzGh5sz2C5asWlP` | 11 | `false` | **0** |
| `2026- MATEMATICA -5TO -SEC 07.10.2026` | `gzKifverfvznw37AMO44` | 11 | `false` | **0** |

---

## 3. Costo en lecturas de Firestore para obtener esta información

Se utilizaron consultas de agregación `.count().get()` en lugar de descargar todos los documentos de estudiantes. Según las reglas de facturación de Cloud Firestore, cada consulta `count()` cobra **1 lectura por cada bloque de hasta 1,000 entradas de índice procesadas** (con un mínimo de **1 lectura** cuando el resultado es `0`).

### Desglose exacto por consulta ejecutada

| Paso | Operación ejecutada | Detalle de cálculo | Lecturas facturables |
| :--- | :--- | :--- | ---: |
| 1 | Listado inicial de `evaluaciones` (`.get()`) | `216` documentos leídos | **216** |
| 2 | Relectura de `evaluaciones` para el conteo de octubre (`.get()`) | `216` documentos leídos | **216** |
| 3 | Conteo con `.count().get()` en las 12 evaluaciones de Primaria (`2026/9`) + `2026/2` | `ceil(n / 1000)` por cada subcolección:<br>• 11,585 → 12<br>• 11,469 → 12<br>• 12,651 → 13<br>• 12,558 → 13<br>• 12,929 → 13<br>• 12,872 → 13<br>• 13,554 → 14<br>• 13,456 → 14 (+ 1 de `2026/2`)<br>• 14,122 → 15<br>• 13,994 → 14<br>• 14,741 → 15<br>• 14,544 → 15 | **164** |
| 4 | Verificación cruzada en las otras `194` evaluaciones (`evaluaciones.get()` + `count()` en `2026/9`) | `216` docs de `evaluaciones` + `194` consultas `count()` con resultado `0` (1 lectura mínima c/u) | **410** |
| 5 | Verificación de evaluaciones con `mesDelExamen = "10"` y metadatos | `216` docs de `evaluaciones` + `21` consultas `count()` en `2026/10` (`20` con `0` + `1` con `8`) + `2` lecturas `.get()` puntuales (`2026/2` y `metadata`) | **239** |
| 6 | Metadatos del SDK Admin (`listCollections` × 44 y `listDocuments` × 22) | `listCollections()` no cobra lecturas de documentos (`0`). `listDocuments()` sobre `estudiantes-evaluados` (12 refs `"2026"` + 10 vacías) | **0 – 22** |

### Resumen del consumo de lecturas

* **Total consumido en esta sesión:** entre **`1,245` y `1,267` lecturas** en Firestore.
* **Desglose:**
  * Consultas ejecutadas directamente por el conteo y verificación (`count()` + `.get()`): **`1,245` lecturas**.
  * Si además se hubiera ejecutado en **una sola corrida** (sin repetir `evaluaciones.get()` 4 veces ni verificar `mesDelExamen = 10`), el costo mínimo habría sido de **`216 + 164 = 380` lecturas** (o `574` incluyendo la verificación de las otras `194` evaluaciones).
* **Ahorro logrado frente a `.get()` completo:** descargar los documentos individuales de estudiantes habría costado **`158,476+` lecturas** solo para los estudiantes de octubre; con `.count().get()` esa parte costó únicamente **`164` lecturas** (un ahorro superior al **99.8%** en esa fase).
