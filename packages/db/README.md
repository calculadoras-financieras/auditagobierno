# packages/db · Base de datos (Cloudflare D1)

## Contenido
- `migrations/` — migraciones SQL, se aplican en orden y **nunca se editan una vez aplicadas en producción** (los cambios van en una migración nueva).
  | Archivo | Contenido |
  |---|---|
  | `0001_contexto_politico.sql` | Usuarios, partidos, personas y cargos, legislaturas, gobiernos, ministerios, acuerdos de coalición |
  | `0002_compromisos_evidencias.sql` | Categorías, evidencias, compromisos, declaraciones, relaciones, historial |
  | `0003_indicadores_evaluacion.sql` | Indicadores, observaciones, metodologías, evaluaciones y aprobaciones |
  | `0004_investigador_operacion.sql` | Fuentes, documentos, candidatos, cobertura, IA, buzón, auditoría, correcciones, ajustes |
  | `0005_reglas_integridad.sql` | 46 disparadores que hacen cumplir las reglas del proyecto |
  | `0006_vistas_publicas.sql` | Vistas que usa la web pública (solo contenido aprobado y publicado) |
  | `0007_datos_base.sql` | 26 categorías, PP y VOX, ajustes (IA desactivada, tope 0 €) |
- `test/schema.test.mjs` — 44 pruebas de las reglas.
- `wrangler.toml` — solo para probar las migraciones en un D1 simulado local.

## Reglas que garantiza la propia base de datos
- Nada se publica sin aprobación de un editor/admin activo; el sistema o la IA no pueden aprobar.
- Un compromiso solo se publica si **cada partido** responsable tiene su propia declaración aprobada, de tipo compromiso, con evidencia verificada.
- No se puede vincular una declaración de un partido a un compromiso de otro.
- Observaciones, evaluaciones, aprobaciones, auditoría, correcciones e historial: **sin modificaciones ni borrados**.
- La URL original y la huella de una evidencia no se pueden cambiar.
- No se evalúa sin metodología aprobada y vigente; el estado de cumplimiento solo cambia con una evaluación aprobada.
- No hay porcentaje de avance sin valor inicial, objetivo, valor actual, unidad y fecha.
- Una legislatura o un gobierno solo pueden figurar como "verificado" con fuente oficial.

## Cómo ejecutar las pruebas (lo hace Claude Code)
```powershell
node --test --test-reporter=spec packages/db/test/schema.test.mjs
```
Comprobación en D1 simulado (sin cuenta de Cloudflare), desde `packages/db`:
```powershell
wrangler d1 migrations apply auditagobierno-dev --local
```
