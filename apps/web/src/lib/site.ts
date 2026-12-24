// Entorno de la web (variable SITE_STAGE de wrangler.jsonc). Solo en «production» la web se deja indexar por los
// buscadores y deja de mostrar el aviso «Versión de desarrollo». Sin la variable (ordenador local) o en «staging»,
// la web se comporta como versión de desarrollo: noindex, robots.txt que lo bloquea todo y sin mapa del sitio.
import { env } from 'cloudflare:workers';

export type SiteStage = 'production' | 'staging' | 'development';

export function siteStage(): SiteStage {
  const v = (env as unknown as Record<string, string | undefined>)['SITE_STAGE'];
  return v === 'production' || v === 'staging' ? v : 'development';
}
export const isPublicSite = () => siteStage() === 'production';

/** robots.txt según el entorno. En producción se excluyen el panel y la API interna. */
export function robotsTxt(stage: SiteStage, origin: string): string {
  if (stage !== 'production') return 'User-agent: *\nDisallow: /\n';
  return `User-agent: *\nDisallow: /admin\nDisallow: /api/\nDisallow: /tarjeta/\n\nSitemap: ${origin}/sitemap.xml\n`;
}
