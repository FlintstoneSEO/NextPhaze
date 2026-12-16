export const imageSets = [
  { source: 'training-lane.webp', name: 'lane', widths: [480, 720, 800, 1080, 1440], quality: 63, sizes: '100vw' },
  { source: 'carrington-wmu-proof.webp', name: 'wmu', widths: [400, 800, 1179], quality: 74,
    sizes: '(max-width: 800px) 100vw, (max-width: 1024px) 52vw, min(30vw, 360px)' }
];

export function responsiveImage(src: string) {
  const set = imageSets.find(item => src === '/images/' + item.source);
  if (!set) return { src };
  const url = (width: number) => `/optimized/${set.name}-${width}.webp`;
  return {
    src: url(set.widths[set.widths.length - 1]),
    srcset: set.widths.map(width => `${url(width)} ${width}w`).join(', '),
    sizes: set.sizes
  };
}
