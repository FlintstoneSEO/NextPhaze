import sharp from 'sharp';
import { imageSets } from '@/utils/images';
import type { APIRoute } from 'astro';

export function getStaticPaths() {
  return [
    { params: { image: 'favicon' }, props: { source: 'nextphaze-logo.png', width: 64, quality: 90 } },
    { params: { image: 'logo-160' }, props: { source: 'nextphaze-logo-transparent.png', width: 160, quality: 90 } },
    { params: { image: 'logo' }, props: { source: 'nextphaze-logo-transparent.png', width: 320, quality: 90 } },
    ...imageSets.flatMap(({ name, source, widths, quality }) => widths.map(width => ({
      params: { image: name + '-' + width },
      props: { source, width, quality }
    })))
  ];
}

export const GET: APIRoute = async ({ props: { source, width, quality } }) => {
  const bytes = await sharp('public/images/' + source).resize({ width, withoutEnlargement: true }).webp({ quality }).toBuffer();
  return new Response(new Uint8Array(bytes), { headers: { 'Content-Type': 'image/webp' } });
};
