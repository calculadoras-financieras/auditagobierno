# 13 · Compromisos y evidencias (Fases 7–8)

## 1. Dónde viven los compromisos
Cada compromiso es un archivo JSON en `data/compromisos/<partido>/<CÓDIGO>.json`; cada evidencia (programa, vídeo, diario de sesiones…) en `data/evidencias/<id>.json`. Guardarlos en el repositorio público da un **historial abierto de cada cambio** (Git), además del historial de la base de datos. Hasta que exista el panel (Fase 6), Claude Code prepara las fichas y el propietario las revisa y aprueba en la conversación.

Códigos: `PP-VIV-0001` (individual PP), `VOX-FIS-0001` (individual VOX), `PPVOX-…` (compartido), `COAL-…` (acuerdo de coalición), `GOB-…` (medida del Gobierno). Las tres letras son el área (VIV vivienda, FIS fiscalidad…).

## 2. Reglas que se comprueban automáticamente
Al validar el archivo (`npm run validate -w @ag/commitments`):
- Cita **literal** y breve (≤ 1.500 caracteres) con su evidencia; si es un documento y está verificada, **página obligatoria**; si es un vídeo, **minuto**.
- Las declaraciones solo pueden ser de partidos que figuran en el compromiso (**nunca se atribuye a un partido lo que dijo otro**).
- Cada partido necesita una declaración propia de tipo compromiso (promesa explícita, condicionada u objetivo verificable): una opinión o una intención **no crean un compromiso**.
- Un compromiso condicionado debe registrar la condición. El prefijo del código debe coincidir con el origen.
- Los documentos descargables deben tener su huella SHA-256.

En la base de datos (migración 0009, además de las reglas de 0005):
- No se publica si la evidencia de alguna declaración no está aprobada.
- Un compromiso **publicado** solo cambia si en la misma operación se registra una **corrección pública** (tabla `corrections`). Desde la migración 0016 lo mismo vale para sus **citas** aprobadas.
- Las correcciones se hacen en el panel (`/admin/compromisos/<código>` → «Corrección pública»), solo con rol editor o administrador y con motivo obligatorio, que se publica. Después se ajusta el archivo de `data/` para que coincida (si no, `sync` lo avisará como «requiere corrección»).
- Una cita que continúa en la página siguiente indica `pagina_fin` («páginas 42–43»).

## 3. Flujo
```
archivo JSON ──validate──▶ sync ──▶ base de datos "en revisión" (invisible)
                                       │ el propietario revisa cita, página y fuente
                                       ▼
                         approve (editor/admin) ──▶ aprobado ──▶ publicado (visible)
```
- `sync` nunca aprueba. Un compromiso aún en revisión se rehace desde el archivo; uno aprobado o publicado con cambios **no se toca** y se informa ("requiere corrección").
- `approve` aprueba evidencias, declaraciones y el compromiso, y lo publica si se indica; todo queda en `audit_log`.

## 4. Evidencias
- `npm run hash -w @ag/commitments -- --url …` calcula la huella SHA-256 de un documento (sin guardarlo) y busca si ya existe copia en Internet Archive (solo consulta).
- `npm run check-links -w @ag/commitments -- --target staging` comprueba los enlaces; uno caído se marca "no disponible" y la web lo indica, **sin sustituir la fuente**. Un 403/429 no se considera caído (puede ser un bloqueo al robot).

## 5. Web pública
- `/compromisos`: listado con filtros por partido, área, estado y tipo (funciona sin JavaScript). Estado vacío explicado.
- `/compromisos/{CÓDIGO}`: qué se comprometió, estado de cumplimiento con su explicación (y "no evaluado ≠ incumplido"), declaraciones con cita literal, partido, fecha, fuente, página o minuto, enlace al original o a la copia archivada, datos de verificación (huella, fecha de consulta, quién localizó la cita), indicadores relacionados con aviso de causalidad e historial.

## 6. Comprobado (30-11-2026)
- 131 pruebas automáticas (12 del sistema de compromisos, 6 de consultas de la web contra la base real, 3 nuevas de la migración 0009).
- En el navegador, con compromisos **ficticios cargados solo en la base local** y borrados después: listado, filtros, ficha, portada.
- Web de pruebas: `/compromisos` muestra el estado vacío; un código inexistente devuelve 404.

## 7. Metodologías de evaluación (01-12-2026)
- Archivo `data/metodologias/<CÓDIGO>.vN.json` por compromiso y versión. Obligatorio: descripción clara, periodo (desde la toma de posesión), fuentes, normas afectadas con su identificador del BOE, indicadores, pasos, fórmula y **qué significa cada uno de los 8 estados**.
- `npm run sync` las importa sin aprobar; `npm run approve-methodology -w @ag/commitments -- --target … --user … --codes …|all --note "…"` registra la aprobación. Una metodología aprobada no se modifica: se crea la versión siguiente, que sustituye a la anterior al aprobarse.
- La base de datos impide evaluar sin metodología aprobada (0005) y que la metodología sea de otro tipo que el compromiso (0010).
- Revisión: `docs/revision/metodologias.md` (generado con `npm run review-md -w @ag/commitments`).
