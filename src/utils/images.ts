export function responsiveImage(src: string) {
  if (src !== '/images/training-lane.webp') return { src };
  return {
    src: '/optimized/lane-1440.webp',
    srcset: '/optimized/lane-720.webp 720w, /optimized/lane-1440.webp 1440w',
    sizes: '100vw'
  };
}
