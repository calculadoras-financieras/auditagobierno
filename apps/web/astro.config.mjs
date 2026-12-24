// Configuración de Astro para Cloudflare Workers (adaptador @astrojs/cloudflare v14).
// `astro dev` ejecuta la web en el mismo motor que producción (workerd) con una D1 local.
import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';
import { inlineScriptHashes } from './src/inline/hashes.mjs';

export default defineConfig({
  output: 'server',
  // Sin sesiones de Astro: evitaría crear un almacén KV innecesario. El panel usará Cloudflare Access (Fase 6).
  session: false,
  site: 'https://revisandopromesas.example', // provisional: se sustituirá por el dominio real (Fase 18)
  adapter: cloudflare({
    // No usamos el servicio de imágenes de pago de Cloudflare: las imágenes se sirven tal cual.
    imageService: 'passthrough',
  }),
  // Política de seguridad de contenidos (CSP, Fase 17): solo se ejecuta el código de la propia web.
  // Astro calcula la huella de sus scripts y estilos; las de nuestros scripts en línea se añaden aquí.
  // Los atributos style="…" (anchos de barras, colores de estado) necesitan 'unsafe-inline' solo para atributos.
  // El buzón usa Cloudflare Turnstile (antispam): su script y su marco solo desde challenges.cloudflare.com.
  // form-action admite el inicio de sesión de Cloudflare Access (si la sesión caduca al enviar un formulario del panel).
  security: {
    csp: {
      algorithm: 'SHA-256',
      directives: ["default-src 'self'", "img-src 'self' data:", "font-src 'self'", "connect-src 'self'", "object-src 'none'", "base-uri 'none'", "form-action 'self' https://*.cloudflareaccess.com", "frame-src https://challenges.cloudflare.com"],
      scriptDirective: { resources: ["'self'", 'https://challenges.cloudflare.com'], hashes: inlineScriptHashes() },
      styleDirective: { resources: ["'self'", { resource: "'unsafe-inline'", kind: 'attribute' }] },
    },
  },
});
