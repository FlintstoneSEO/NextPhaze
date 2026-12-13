import sharp from 'sharp';
import type { APIRoute } from 'astro';

export function getStaticPaths() {
  return [
    { params: { image: 'logo' }, props: { source: 'nextphaze-logo-transparent.png', width: 320, quality: 90 } },
    ...[720, 1440].map(width => ({
      params: { image: 'lane-' + width },
      props: { source: 'training-lane.webp', width, quality: 76 }
    }))
  ];
}

export const GET: APIRoute = async ({ props: { source, width, quality } }) => {
  const bytes = await sharp('public/images/' + source).resize({ width, withoutEnlargement: true }).webp({ quality }).toBuffer();
  return new Response(new Uint8Array(bytes), { headers: { 'Content-Type': 'image/webp' } });
};
