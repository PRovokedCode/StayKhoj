import { useState } from 'react';
import { IMAGE_LIMITS } from '../constants/config.js';

export default function PhotoGallery({ images = [], title = 'PG listing' }) {
  const safeImages = Array.isArray(images)
    ? images.filter(Boolean).slice(0, IMAGE_LIMITS.MAX_COUNT)
    : [];

  const imagesKey = safeImages.join('|');
  const [selection, setSelection] = useState({ imagesKey, index: 0 });
  const selectedIndex =
    selection.imagesKey === imagesKey && selection.index < safeImages.length
      ? selection.index
      : 0;

  if (safeImages.length === 0) {
    return (
      <div className="border-[3px] border-ink bg-cream-2 aspect-[16/10] flex items-center justify-center font-mono text-label uppercase text-ink-2">
        NO PHOTO
      </div>
    );
  }

  const activeImage = safeImages[selectedIndex] || safeImages[0];

  return (
    <div className="space-y-3">
      <div className="border-[3px] border-ink bg-cream-2 overflow-hidden">
        <img
          src={activeImage}
          alt={`${title} — photo ${selectedIndex + 1} of ${safeImages.length}`}
          width="800"
          height="600"
          fetchPriority="high"
          className="aspect-[16/10] w-full object-cover"
        />
      </div>

      {safeImages.length > 1 ? (
        <div
          role="group"
          aria-label="Listing photo thumbnails"
          className="flex flex-wrap gap-3"
        >
          {safeImages.map((src, index) => {
            const isSelected = index === selectedIndex;
            return (
              <button
                key={`${src}-${index}`}
                type="button"
                aria-label={`View photo ${index + 1} of ${safeImages.length}`}
                aria-pressed={isSelected}
                onClick={() => setSelection({ imagesKey, index })}
                className={`min-h-[44px] min-w-[44px] h-16 w-20 overflow-hidden border-2 border-ink bg-cream-2 p-0 ${
                  isSelected ? 'shadow-sm' : ''
                }`}
              >
                <img
                  src={src}
                  alt=""
                  width="160"
                  height="120"
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
