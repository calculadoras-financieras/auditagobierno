// Pruebas del buscador de candidatos por reglas (Fase 13). Frases FICTICIAS, solo aquí.
import { describe, expect, test } from 'vitest';
import { classify, cleanText, detectCandidates, extractCondition, extractDeadline, extractTarget, findDuplicate, fragments, guessCategory, joinPages, repeatLinks, sameRepeatedPromise, sentences, splitPages } from '../src/candidates.ts';

test('unir páginas: quita el número impreso y rehace la palabra cortada', () => {
  expect(joinPages(['un conjunto de pro-', '14 gramas de gasto'])).toBe('un conjunto de programas de gasto');
  expect(joinPages(['subirán', '43 cada año'])).toBe('subirán cada año');
  expect(joinPages(['una sola página'])).toBe('una sola página');
});

describe('repeticiones de la misma promesa (Fase 14)', () => {
  const q = 'Construiremos cien mil viviendas públicas de alquiler asequible para jóvenes';
  test('regla estricta: la misma promesa con pocas palabras cambiadas sí; promesas distintas que se parecen, no', () => {
    expect(sameRepeatedPromise(q, 'Construiremos cien mil viviendas públicas de alquiler asequible destinadas a jóvenes')).toBe(true);
    expect(sameRepeatedPromise('Incompatibilidad de cargos políticos para candidatos durante cinco años', 'Incompatibilidad de cargos políticos para vocales y jueces del órgano')).toBe(false);
    expect(sameRepeatedPromise('Bajaremos el impuesto ficticio de las familias al 10 % este año', 'Bajaremos el impuesto ficticio de las familias al 4 % este año')).toBe(false);
  });
  test('enlaces solo entre medidas distintas del mismo partido; la principal es la de mayor puntuación', () => {
    const links = repeatLinks([
      { id: 'a', party: 'aa', key: 'm1', quote: q, confidence: 0.6, isCommitment: true },
      { id: 'b', party: 'aa', key: 'm2', quote: `${q} en España`, confidence: 0.8, isCommitment: true },
      { id: 'c', party: 'bb', key: 'm3', quote: q, confidence: 0.9, isCommitment: true },
      { id: 'e', party: 'aa', key: 'm4', quote: q, confidence: 0.5, isCommitment: false },
    ]);
    expect(Object.fromEntries(links)).toEqual({ a: 'b' });
  });
});

describe('texto', () => {
  test('páginas por salto de página, numeradas desde 1, sin páginas vacías', () => {
    expect(splitPages('uno\fdos\f  \ftres').map((p) => p.page)).toEqual([1, 2, 4]);
  });
  test('une palabras partidas al final de línea y normaliza espacios', () => {
    expect(cleanText('AGENTE QUE AC-\nTÚA   bien')).toBe('AGENTE QUE ACTÚA bien');
  });
  test('fragmentos: medidas numeradas con punto (estilo VOX); un número suelto de pie de página no es medida', () => {
    const f = fragments({ page: 1, text: '9. Ni uno más. Prohibición de las cosas de ejemplo.\n14\n10. Endurecimiento de los requisitos ficticios.\n55 Acordaremos con las regiones un plan ficticio.' });
    expect(f.map((x) => x.measure)).toEqual(['9', '10', '55']);
  });
  test('fragmentos: medidas numeradas y viñetas', () => {
    const f = fragments({ page: 3, text: '12 CREAREMOS UN REGISTRO\nPÚBLICO. Texto de la medida.\n13 BAJAREMOS LA TASA. Otra.\n• Aprobación de un plan nacional.\n• Fomento del deporte.' });
    expect(f.map((x) => [x.measure, x.text])).toEqual([
      ['12', 'CREAREMOS UN REGISTRO PÚBLICO. Texto de la medida.'],
      ['13', 'BAJAREMOS LA TASA. Otra.'],
      [null, 'Aprobación de un plan nacional.'],
      [null, 'Fomento del deporte.'],
    ]);
  });
  test('frases', () => {
    expect(sentences('Primera frase bastante larga. Segunda frase también larga; «Tercera» frase final larga.')).toHaveLength(3);
  });
});

describe('clasificación (metodología §2 y M-014)', () => {
  test('promesa explícita con verbo en futuro, con cifra, plazo y norma', () => {
    const c = classify('Aprobaremos una ley para bajar el impuesto al 4 % en los primeros 100 días.')!;
    expect(c).toMatchObject({ kind: 'promesa_explicita', is_commitment: true });
    expect(c.confidence).toBe(0.95);
    expect(c.rationale).toContain('aprobaremos');
  });
  test('futuro impersonal («Se garantizará») y medida en sustantivo o infinitivo al inicio de la viñeta', () => {
    expect(classify('Se garantizará la apertura de las oficinas cada día.')?.kind).toBe('promesa_explicita');
    expect(classify('Derogación de la ley ficticia de ejemplo.', true)).toMatchObject({ kind: 'promesa_explicita', confidence: 0.55 });
    expect(classify('Recuperar el plan ficticio de inmediato.', true)).toMatchObject({ kind: 'promesa_explicita', confidence: 0.5 });
  });
  test('intenciones: no son compromiso', () => {
    for (const s of ['Impulsaremos la colaboración entre administraciones.', 'Estudiaremos nuevas fórmulas de ejemplo.', 'Se promoverán estudios sobre el asunto.']) {
      expect(classify(s), s).toMatchObject({ kind: 'intencion_politica', is_commitment: false });
    }
    expect(classify('Fomento de la lectura en las bibliotecas.', true)?.kind).toBe('intencion_politica');
  });
  test('condicionado', () => {
    const s = 'Si la economía lo permite, bajaremos la tasa ficticia un 10 %.';
    expect(classify(s)?.kind).toBe('compromiso_condicionado');
    expect(extractCondition(s)).toBe('Si la economía lo permite');
  });
  test('medida sin verbo con cifra o plazo; una descripción con cifras no lo es', () => {
    expect(classify('Cuota de cero euros para los ingresos bajos de ejemplo.', true)).toMatchObject({ kind: 'promesa_explicita', confidence: 0.5 });
    expect(classify('Desalojo del local ficticio en menos de 24 horas.', true)?.kind).toBe('promesa_explicita');
    expect(classify('El país ha recibido 5 millones de visitas en 5 años.', true)).toBeNull();
  });
  test('verbos genéricos puntúan menos', () => {
    expect(classify('Reforzaremos la atención en las oficinas de ejemplo.')!.confidence).toBe(0.45);
  });
  test('frases descriptivas u opiniones no son candidatas', () => {
    expect(classify('El paro ha subido durante los últimos años en el país.')).toBeNull();
    expect(classify('La ley ficticia es un error del Gobierno anterior.')).toBeNull();
  });
});

describe('datos de la frase', () => {
  test('objetivo cuantitativo y plazo', () => {
    expect(extractTarget('Construiremos un millón de viviendas en la legislatura.')).toBe('un millón de viviendas');
    expect(extractTarget('Bajaremos la tasa al 4 % para todos.')).toBe('4 %');
    expect(extractDeadline('Lo aprobaremos en los primeros 100 días de Gobierno.')).toBe('en los primeros 100 días');
    expect(extractDeadline('Lo haremos antes de que termine la legislatura.')).toBe('antes de que termine la legislatura');
  });
  test('área probable por palabras clave', () => {
    expect(guessCategory('Bajaremos el IRPF y el IVA de los alimentos')).toBe('fiscalidad');
    expect(guessCategory('Revalorizaremos las pensiones con el IPC')).toBe('pensiones');
    expect(guessCategory('Frase sin tema reconocible alguno')).toBeNull();
  });
  test('posible duplicado solo del mismo partido', () => {
    const existing = [{ code: 'AA-VIV-0001', party: 'aa', quotes: ['Construiremos un millón de viviendas.'] }];
    expect(findDuplicate('CONSTRUIREMOS UN MILLÓN DE VIVIENDAS en diez años', 'aa', existing)).toBe('AA-VIV-0001');
    expect(findDuplicate('Construiremos un millón de viviendas', 'bb', existing)).toBeNull();
    expect(findDuplicate('Bajaremos los impuestos a las familias', 'aa', existing)).toBeNull();
    // Cita registrada de dos frases: la primera frase sola también se reconoce
    const two = [{ code: 'AA-INM-0001', party: 'aa', quotes: ['Prohibición de las cosas ficticias de ejemplo. Segunda frase de la cita.'] }];
    expect(findDuplicate('Prohibición de las cosas ficticias de ejemplo.', 'aa', two)).toBe('AA-INM-0001');
  });
});

describe('detección completa', () => {
  test('las líneas de índice del documento no son candidatas', () => {
    const raw = 'HAREMOS UN PAÍS FICTICIO - Pág. 12 1.2 EL ESTADO HARÁ COSAS - Pág. 14 1.3 OTRA COSA - Pág. 15';
    expect(detectCandidates(splitPages(raw), { party: 'aa', existing: [] })).toEqual([]);
  });
  test('página, medida, sin repeticiones y con los datos extraídos', () => {
    const raw = 'Portada\f7 CONSTRUIREMOS UN MILLÓN DE\nVIVIENDAS. Estudiaremos nuevas ayudas.\n• Derogación de la ley ficticia.\f7 CONSTRUIREMOS UN MILLÓN DE VIVIENDAS.';
    const c = detectCandidates(splitPages(raw), { party: 'aa', existing: [] });
    expect(c.map((x) => [x.page, x.measure, x.kind, x.category_id])).toEqual([
      [2, '7', 'promesa_explicita', 'vivienda'],
      [2, '7', 'intencion_politica', 'vivienda'],
      [2, null, 'promesa_explicita', null],
    ]);
    expect(c[0]!.quantitative_target).toBe('UN MILLÓN DE VIVIENDAS'); // literal, tal como está en el texto
  });
});
