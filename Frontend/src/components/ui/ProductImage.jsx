import { useEffect, useRef, useState } from 'react';

// Every product without a picture gets its own printed-textile swatch instead of a blank box
const SWATCHES = [
  'pattern-bandhani bg-dye-600',
  'pattern-block bg-madder-500',
  'pattern-ikat bg-dye-800',
  'pattern-bandhani bg-madder-600',
  'pattern-block bg-leaf-600',
  'pattern-ikat bg-turmeric-500 [--p:rgb(255_255_255/0.55)]',
];
const swatchFor = (name = '') => SWATCHES[[...name].reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % SWATCHES.length];

export default function ProductImage({ src, alt = '', name = '', className = '', ratio = 'aspect-[3/4]' }) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const imgRef = useRef(null);

  // an image that was already cached can finish loading before React is listening
  useEffect(() => {
    if (imgRef.current?.complete && imgRef.current.naturalWidth > 0) setLoaded(true);
  }, [src]);

  if (!src || failed) {
    return (
      <div role="img" aria-label={alt || name} className={`${ratio} ${swatchFor(name)} grid place-items-center overflow-hidden ${className}`}>
        <span className="rounded-full bg-white/90 px-4 py-2 font-display text-lg font-bold text-ink">
          {(name || 'FCS').slice(0, 2).toUpperCase()}
        </span>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-dye-50 ${ratio} ${className}`}>
      {!loaded && <div className="skeleton absolute inset-0 rounded-none" aria-hidden="true" />}
      <img
        ref={imgRef}
        src={src}
        alt={alt || name}
        loading="lazy"
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
        className={`h-full w-full object-cover transition-opacity duration-500 ${loaded ? 'opacity-100' : 'opacity-0'}`}
      />
    </div>
  );
}
