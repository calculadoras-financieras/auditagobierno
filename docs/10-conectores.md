# 10 · Conectores de datos oficiales (Fase 9)

Código: `packages/connectors/`. Funcionan igual en Node (GitHub Actions) y en Cloudflare Workers.

## 1. Qué hace cada conector

| Conector | Fuente | Qué devuelve | Comportamiento especial |
|---|---|---|---|
| `ine` | API Tempus3 JSON del INE (`DATOS_SERIE/{código}?tip=AM`) | Observaciones normalizadas de una serie | Tipo de dato del INE → estado (`Definitivo`, `Provisional`, `Avance`); datos secretos sin valor numérico |
| `eurostat` | API de difusión de Eurostat (JSON-stat 2.0) | Observaciones de UNA serie (si la consulta devuelve varias, error) | Los periodos sin dato publicado se omiten; marcas `p`→provisional, `e`/`s`→estimado, `c`→confidencial; todas se conservan en `sourceFlags` |
| `boe` | API de datos abiertos del BOE (sumario diario) | Lista de disposiciones: identificador, título, sección, departamento, epígrafe, enlaces PDF/HTML/XML | Días sin BOE (domingos) → `null`, no error |

Común a todos (`src/http.ts`):
- Identificación: `AuditaGobierno/0.1 (+https://github.com/calculadoras-financieras/auditagobierno)`. **No contiene la palabra "Bot"**: el cortafuegos del INE la bloquea con 403 (comprobado el 30-11-2026).
- Tiempo máximo de 30 s; 2 reintentos con espera creciente (2 s, 8 s) solo ante errores de red, 429 o 5xx. Un 403/4xx no se reintenta (respeto de bloqueos).
- Huella SHA-256 de cada respuesta.
- Validación del formato con Zod: si un organismo cambia su formato, el conector falla con un mensaje claro y **no devuelve datos dudosos**.
- Un periodo con formato desconocido es un error: nunca se adivina.

## 2. Series verificadas (catálogo `src/catalog.ts`, comprobadas el 30-11-2026)

| Id | Organismo | Código / consulta | Periodicidad |
|---|---|---|---|
| `ine-ipc-variacion-anual` | INE | `IPC290750` (tabla 76125, ECOICOP ver.2, base 2025) | Mensual |
| `ine-epa-tasa-paro` | INE | `EPA452434` (tabla 65334) | Trimestral |
| `ine-pib-variacion-anual` | INE | `CNTR6654` (tabla 67822, ajustado de estacionalidad y calendario) | Trimestral |
| `eurostat-tasa-paro-mensual` | Eurostat | `une_rt_m` geo=ES, s_adj=SA, age=TOTAL, sex=T, unit=PC_ACT | Mensual |
| `eurostat-ipca-variacion-anual` | Eurostat | `prc_hicp_minr` geo=ES, coicop18=TOTAL, unit=RCH_A | Mensual |
| `eurostat-deuda-publica-pib` | Eurostat | `gov_10q_ggdebt` geo=ES, sector=S13, na_item=GD, unit=PC_GDP | Trimestral |

## 3. Rupturas de serie detectadas

| Serie | Antes | Después | Consecuencia |
|---|---|---|---|
| IPC (INE) | `IPC251856`, base 2021, hasta dic-2025 | `IPC290750`, ECOICOP ver.2 base 2025, desde 2026 | Las comparaciones antes/después de 2026 deben usar el enlace oficial del INE o advertir de la ruptura (Fase 10, `indicator_relations`). |
| IPCA (Eurostat) | `prc_hicp_manr`, 1997–2025 | `prc_hicp_minr`, ECOICOP ver.2 | Ídem. |

## 4. Diferencias metodológicas conocidas (se mostrarán en la web)
- **Paro INE (EPA) vs Eurostat**: la EPA es trimestral y sin desestacionalizar en la serie elegida; Eurostat publica una estimación mensual armonizada y desestacionalizada. Ambas se mostrarán; ninguna se elige como "correcta".
- **IPC (INE) vs IPCA (Eurostat)**: el IPCA está armonizado para comparar entre países de la UE; sus ponderaciones y cobertura difieren del IPC nacional.

## 5. Limitaciones actuales
- Las etiquetas de unidad de Eurostat llegan en inglés (la API ofrece EN/FR/DE). La ficha del indicador las traducirá.
- `valueOriginal` es el número tal como llega en el JSON convertido a texto (p. ej. `5.0` llega como `5`). La respuesta íntegra queda identificada por su huella SHA-256; guardar copia íntegra en R2 se valorará en la Fase 16.
- Los conectores **todavía no escriben en la base de datos**: eso se hará en la Fase 10, cuando cada indicador tenga su ficha aprobada.

## 6. Pruebas
- Automáticas (`npm test`): usan respuestas **reales** grabadas el 30-11-2026 en `test/fixtures/` (sin conexión a Internet).
- En vivo (`npm run smoke -w @ag/connectors`): consulta las APIs reales y muestra lo que se obtendría, sin escribir nada.
