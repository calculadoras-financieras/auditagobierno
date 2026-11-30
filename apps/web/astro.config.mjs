// Configuración de Astro para Cloudflare Workers (adaptador @astrojs/cloudflare v14).
// `astro dev` ejecuta la web en el mismo motor que producción (workerd) con una D1 local.
import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';

export default defineConfig({
  output: 'server',
  // Sin sesiones de Astro: evitaría crear un almacén KV innecesario. El panel usará Cloudflare Access (Fase 6).
  session: false,
  site: 'https://auditagobierno.example', // provisional: se sustituirá por el dominio real (Fase 18)
  adapter: cloudflare({
    // No usamos el servicio de imágenes de pago de Cloudflare: las imágenes se sirven tal cual.
    imageService: 'passthrough',
  }),
});
