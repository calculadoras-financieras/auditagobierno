# 11 · Motor de indicadores y evaluación (Fase 10)

## 1. Flujo
```
catálogo (fichas)  ──sync──▶  indicators (SIN aprobar)
                                   │  aprobación humana (editor/admin) → approved_by, approved_at [, published_at]
                                   ▼
conectores ──▶ planificador ──▶ observations (nuevas o revisiones; nunca se modifican)
                                   │
                                   ▼
                          v_observations_current (valor vigente = último eslabón de revisiones)
```

## 2. Reglas garantizadas por la base de datos (migración 0008)
- **Sin ficha aprobada no se captura ningún dato** (disparador sobre `observations`).
- **Si cambia el contenido de una ficha aprobada, su aprobación y publicación se anulan** en el mismo cambio; hay que volver a aprobarla. Activar/desactivar el indicador o anotar la próxima publicación no la anula.
- El valor vigente sigue la cadena de revisiones (`revision_of`), no solo la hora de captura.

## 3. Captura (`packages/indicators`)
- Primera vez: histórico desde `historyFrom` (2018). Después: últimos 8 periodos, para detectar revisiones del organismo.
- Mismo valor, estado y código → no se inserta nada. Cambio → fila nueva enlazada a la anterior.
- Cada ejecución queda en `fetch_runs` (inicio, fin, leídos, escritos, error).
- Escritura en producción solo con `--confirm-production` (y autorización del propietario).

Comandos (desde la raíz; los ejecuta Claude Code):
```bash
npm run ingest   -w @ag/indicators -- --target local|staging
npm run approve  -w @ag/indicators -- --target staging --user <id> --ids all --publish --note "…"
npm run add-user -w @ag/indicators -- --target staging --id <id> --name "…" --email … --role admin
npm run fichas   -w @ag/indicators     # regenera docs/fichas/indicadores.md
```

## 4. Motor de evaluación (`packages/core/src/evaluation.ts`)
- `progressPct`: (actual − inicial) / (objetivo − inicial) × 100. Sirve para objetivos de subida y bajada; sin recortes (puede ser negativo o > 100). **Sin datos completos devuelve "no evaluable" con el motivo, nunca 0 %.**
- `linearReference`: valor esperado si el avance fuera constante hasta el plazo. Siempre acompañado del aviso "No es una predicción".
- Sin IA: fórmulas deterministas y probadas.

## 5. Prueba real en la base local (30-11-2026)
Con un editor de prueba **solo local**: 6 fichas aprobadas; primera captura 422 observaciones (IPC 107, EPA 35, PIB 35, paro Eurostat 105, IPCA 106, deuda 34); segunda captura sin duplicados; la web local muestra "6 indicadores publicados".

## 6. Base de pruebas (staging), 30-11-2026
Fichas aprobadas por el propietario (`u-propietario`, "Propietario de AuditaGobierno"). Migración 0008 aplicada. Carga inicial: 422 observaciones, 6 ejecuciones correctas en `fetch_runs`, 7 entradas de auditoría (alta de usuario + 6 aprobaciones). La web de pruebas muestra "6 indicadores publicados". **Producción no se ha tocado** (sigue en la migración 0007, sin datos).
