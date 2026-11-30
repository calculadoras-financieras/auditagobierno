-- 0007 · Datos base de configuración (reales, no ficticios)
-- Solo se cargan datos de configuración verificables: categorías del encargo y los dos partidos.
-- No se carga ninguna legislatura, gobierno, compromiso ni cifra: se introducirán con su fuente oficial.

INSERT INTO categories (id, position, name) VALUES
  ('economia',                 1, 'Economía'),
  ('empleo',                   2, 'Empleo'),
  ('vivienda',                 3, 'Vivienda'),
  ('sanidad',                  4, 'Sanidad'),
  ('educacion',                5, 'Educación'),
  ('pensiones',                6, 'Pensiones'),
  ('servicios-sociales',       7, 'Servicios sociales'),
  ('inmigracion',              8, 'Inmigración'),
  ('seguridad',                9, 'Seguridad'),
  ('defensa',                 10, 'Defensa'),
  ('politica-exterior',       11, 'Política exterior'),
  ('justicia',                12, 'Justicia'),
  ('administracion-publica',  13, 'Administración pública'),
  ('fiscalidad',              14, 'Fiscalidad'),
  ('energia',                 15, 'Energía'),
  ('medio-ambiente',          16, 'Medio ambiente'),
  ('transporte',              17, 'Transporte e infraestructuras'),
  ('agricultura',             18, 'Agricultura y ganadería'),
  ('industria',               19, 'Industria'),
  ('ciencia-tecnologia',      20, 'Ciencia y tecnología'),
  ('cultura',                 21, 'Cultura'),
  ('igualdad',                22, 'Igualdad'),
  ('familia-natalidad',       23, 'Familia y natalidad'),
  ('politica-territorial',    24, 'Política territorial'),
  ('union-europea',           25, 'Unión Europea'),
  ('otros',                   26, 'Otros asuntos');

INSERT INTO parties (id, acronym, name, official_url) VALUES
  ('pp',  'PP',  'Partido Popular', 'https://www.pp.es'),
  ('vox', 'VOX', 'VOX',             'https://www.voxespana.es');

INSERT INTO settings (key, value, description) VALUES
  ('legislatura_referencia', '',    'Id de la legislatura que se audita. Vacío hasta que exista fuente oficial.'),
  ('ia_activada',            '0',   'La extracción con IA está desactivada hasta que el propietario la autorice.'),
  ('ia_tope_mensual_eur',    '0',   'Tope de gasto mensual en IA. 0 = sin gasto permitido.'),
  ('sugerencias_dias_conservacion', '180', 'Días tras los que se borran el email y el hash de IP del buzón ciudadano.');
