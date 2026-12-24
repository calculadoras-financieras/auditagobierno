// Imagen de la vista previa cuando alguien pega un enlace en una red. Las redes solo admiten PNG ya hechos, así que hay una
// por partido y estado (public/og/, creadas con scripts/og-images.ts); el texto de la promesa va en el título del enlace.
import { STATUS_ORDER } from './status-style.ts';
export const OG_PARTIES = ['PP', 'VOX', 'PP, VOX'];
const slug = (parties: string) => parties.split(',').map((p) => p.trim().toLowerCase()).sort().join('-');
const GENERIC = '/og.png';
export const ogFor = {
  promise(parties: string, status: string, governing: boolean): string {
    const s = OG_PARTIES.map(slug).includes(slug(parties)) && (STATUS_ORDER as string[]).includes(status) ? status : null;
    return s ? `/og/${slug(parties)}-${s === 'no_evaluable' && !governing ? 'por_empezar' : s}.png` : GENERIC;
  },
  party: (party: string) => (['pp', 'vox'].includes(slug(party)) ? `/og/${slug(party)}.png` : GENERIC),
};
