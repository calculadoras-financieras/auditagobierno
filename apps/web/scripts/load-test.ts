// Prueba de carga (Fase 17): muchas visitas simultáneas a las páginas principales de una web YA arrancada
// (por defecto la versión compilada en http://localhost:4322 con la base de datos local). Mide tiempos y errores.
// No usar contra la web de pruebas ni la de producción sin autorización. Uso:
//   npm run load-test -w @ag/web -- [--url http://localhost:4322] [--concurrency 20] [--requests 200]
const args = new Map<string, string>();
for (let i = 2; i < process.argv.length; i += 2) args.set(process.argv[i]!.replace(/^--/, ''), process.argv[i + 1] ?? '');
const base = args.get('url') ?? 'http://localhost:4322';
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(base)) throw new Error('Solo contra una web local (localhost): la carga contra webs públicas necesita autorización');
const concurrency = Number(args.get('concurrency') ?? 20);
const total = Number(args.get('requests') ?? 200);

const PAGES = ['/', '/compromisos', '/compromisos/PP-VIV-0001', '/comparador', '/indicadores', '/indicadores/ine-ipc-variacion-anual', '/metodologia', '/datos', '/fuentes'];

const pct = (xs: number[], p: number) => { const s = [...xs].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))] ?? 0; };

async function hammer(path: string) {
  const times: number[] = [];
  let errors = 0;
  let next = 0;
  const worker = async () => {
    while (next < total) {
      next++;
      const t0 = performance.now();
      try {
        const r = await fetch(base + path);
        await r.arrayBuffer();
        if (r.status !== 200) errors++;
      } catch { errors++; }
      times.push(performance.now() - t0);
    }
  };
  const t0 = performance.now();
  await Promise.all(Array.from({ length: concurrency }, worker));
  const secs = (performance.now() - t0) / 1000;
  return { path, p50: pct(times, 50), p95: pct(times, 95), max: Math.max(...times), rps: times.length / secs, errors };
}

console.log(`Carga contra ${base}: ${total} peticiones por página, ${concurrency} a la vez\n`);
const rows = [];
for (const p of PAGES) rows.push(await hammer(p));
console.table(rows.map((r) => ({ página: r.path, 'mediana (ms)': Math.round(r.p50), 'p95 (ms)': Math.round(r.p95), 'máx (ms)': Math.round(r.max), 'peticiones/s': Math.round(r.rps), errores: r.errors })));
const worst = rows.reduce((a, b) => (b.p95 > a.p95 ? b : a));
const errs = rows.reduce((s, r) => s + r.errors, 0);
console.log(`\nResultado: ${errs === 0 ? 'sin errores' : `${errs} errores`}; página más lenta (p95): ${worst.path} (${Math.round(worst.p95)} ms).`);
if (errs) process.exitCode = 1;
