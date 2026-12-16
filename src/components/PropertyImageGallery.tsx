import React, { useState, useRef } from 'react';
import { ChevronLeft, ChevronRight, Camera } from 'lucide-react';
import { normalizePropertyPhotos } from '../utils/imageProcessor';

interface PropertyImageGalleryProps {
  imageUrl?: string;
  galleryUrls?: string[];
  title: string;
  aspectClassName?: string;
  showThumbnails?: boolean;
  onImageClick?: () => void;
  topLeftOverlay?: React.ReactNode;
  topRightOverlay?: React.ReactNode;
  bottomLeftOverlay?: React.ReactNode;
}

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=800&auto=format&fit=crop&q=80';

export const PropertyImageGallery: React.FC<PropertyImageGalleryProps> = ({
  imageUrl,
  galleryUrls,
  title,
  aspectClassName = 'aspect-16/9',
  showThumbnails = false,
  onImageClick,
  topLeftOverlay,
  topRightOverlay,
  bottomLeftOverlay,
}) => {
  const photos = normalizePropertyPhotos(imageUrl, galleryUrls);
  const displayPhotos = photos.length > 0 ? photos : [FALLBACK_IMAGE];
  const [activeIndex, setActiveIndex] = useState(0);
  const touchStartX = useRef<number | null>(null);

  const safeIndex = activeIndex >= displayPhotos.length ? 0 : activeIndex;
  const hasMultiple = displayPhotos.length > 1;

  const handlePrev = (e: React.MouseEvent) => {
    e.stopPropagation();
    setActiveIndex((prev) => (prev - 1 + displayPhotos.length) % displayPhotos.length);
  };

  const handleNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    setActiveIndex((prev) => (prev + 1) % displayPhotos.length);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (!hasMultiple) return;
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!hasMultiple || touchStartX.current === null) return;
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 36) {
      if (diff > 0) {
        setActiveIndex((prev) => (prev + 1) % displayPhotos.length);
      } else {
        setActiveIndex((prev) => (prev - 1 + displayPhotos.length) % displayPhotos.length);
      }
    }
    touchStartX.current = null;
  };

  return (
    <div className="w-full">
      <div
        onClick={onImageClick}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className={`relative ${aspectClassName} bg-slate-900 overflow-hidden select-none group/gallery ${
          onImageClick ? 'cursor-pointer' : ''
        }`}
      >
        <img
          src={displayPhotos[safeIndex]}
          alt={`${title} - Foto ${safeIndex + 1}`}
          className="w-full h-full object-cover transition-transform duration-500 group-hover/gallery:scale-103"
          referrerPolicy="no-referrer"
        />

        {/* Gradiente sutil para legibilidad de controles */}
        {hasMultiple && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/55 to-transparent" />
        )}

        {/* Overlays superiores */}
        {topLeftOverlay && (
          <div className="absolute top-3 left-3 z-10">{topLeftOverlay}</div>
        )}
        {topRightOverlay && (
          <div className="absolute top-3 right-3 z-10">{topRightOverlay}</div>
        )}
        {bottomLeftOverlay && (
          <div className="absolute bottom-3 left-3 z-10">{bottomLeftOverlay}</div>
        )}

        {/* Flechas de navegación (siempre táctiles en móvil, discretas en escritorio) */}
        {hasMultiple && (
          <>
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Foto anterior"
              className="absolute left-2 top-1/2 -translate-y-1/2 z-10 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-black/55 hover:bg-black/80 text-white flex items-center justify-center backdrop-blur-xs transition opacity-90 sm:opacity-0 sm:group-hover/gallery:opacity-100 cursor-pointer shadow-md"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Siguiente foto"
              className="absolute right-2 top-1/2 -translate-y-1/2 z-10 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-black/55 hover:bg-black/80 text-white flex items-center justify-center backdrop-blur-xs transition opacity-90 sm:opacity-0 sm:group-hover/gallery:opacity-100 cursor-pointer shadow-md"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </>
        )}

        {/* Contador de fotos (e.g. 1 / 4) */}
        <div className="absolute bottom-2.5 right-2.5 z-10 bg-black/65 backdrop-blur-xs text-white text-[10px] font-bold px-2 py-0.5 rounded-md flex items-center gap-1">
          <Camera className="w-3 h-3 text-[#FFCD00]" />
          <span className="tabular-nums">
            {safeIndex + 1}/{displayPhotos.length}
          </span>
        </div>

        {/* Dots indicadores para 2-4 fotos */}
        {hasMultiple && !showThumbnails && (
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5">
            {displayPhotos.map((_, idx) => (
              <button
                key={idx}
                type="button"
                aria-label={`Ver foto ${idx + 1}`}
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveIndex(idx);
                }}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  idx === safeIndex
                    ? 'w-5 bg-[#FFCD00] shadow-xs'
                    : 'w-1.5 bg-white/60 hover:bg-white'
                }`}
              />
            ))}
          </div>
        )}
      </div>

      {/* Tira de miniaturas interactiva (ideal para modales de detalle o vista previa) */}
      {showThumbnails && hasMultiple && (
        <div className="grid grid-cols-4 gap-2 p-2.5 bg-slate-100 border-t border-slate-200">
          {displayPhotos.map((photo, idx) => (
            <button
              key={idx}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setActiveIndex(idx);
              }}
              className={`relative aspect-16/10 rounded-lg overflow-hidden border-2 transition cursor-pointer ${
                idx === safeIndex
                  ? 'border-[#FFCD00] ring-2 ring-[#0A192F]/20 shadow-sm'
                  : 'border-transparent opacity-70 hover:opacity-100'
              }`}
            >
              <img
                src={photo}
                alt={`${title} miniatura ${idx + 1}`}
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
              <span className="absolute bottom-1 right-1 bg-black/70 text-white text-[9px] font-bold px-1 rounded">
                {idx + 1}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
