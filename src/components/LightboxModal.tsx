import { useEffect } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { ResilientImage } from './ResilientImage';

export interface LightboxItem {
  src: string;
  alt: string;
  caption?: string;
}

interface LightboxModalProps {
  items: LightboxItem[];
  activeIndex: number | null;
  onClose: () => void;
  onChangeIndex: (nextIndex: number) => void;
}

export function LightboxModal({
  items,
  activeIndex,
  onClose,
  onChangeIndex,
}: LightboxModalProps) {
  const isOpen = activeIndex !== null && items[activeIndex] !== undefined;

  useEffect(() => {
    if (!isOpen || activeIndex === null) return;

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight' && items.length > 1) {
        onChangeIndex((activeIndex + 1) % items.length);
      }
      if (e.key === 'ArrowLeft' && items.length > 1) {
        onChangeIndex((activeIndex - 1 + items.length) % items.length);
      }
    };

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [isOpen, activeIndex, items.length, onClose, onChangeIndex]);

  if (!isOpen || activeIndex === null) return null;

  const current = items[activeIndex];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={current.alt}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#141211]/90 p-4 sm:p-8"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl flex flex-col items-center"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-full flex items-center justify-between mb-3 text-[#FAF9F7]">
          <span className="text-xs tracking-wide text-[#FAF9F7]/70 tabular-nums">
            {items.length > 1 ? `${activeIndex + 1} / ${items.length}` : ''}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Zavřít náhled"
            className="inline-flex items-center justify-center w-11 h-11 rounded-md text-[#FAF9F7] hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="relative w-full flex items-center justify-center">
          {items.length > 1 && (
            <button
              type="button"
              onClick={() => onChangeIndex((activeIndex - 1 + items.length) % items.length)}
              aria-label="Předchozí obrázek"
              className="hidden sm:inline-flex items-center justify-center w-11 h-11 rounded-md bg-[#141211]/70 text-white hover:bg-[#141211] border border-white/15 mr-3 shrink-0 focus-visible:outline-2 focus-visible:outline-white transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          )}

          <div className="max-h-[75vh] overflow-hidden rounded-lg bg-white/5 border border-white/10 flex items-center justify-center">
            <ResilientImage
              src={current.src}
              alt={current.alt}
              loading="eager"
              className="max-h-[75vh] max-w-full w-auto h-auto object-contain"
            />
          </div>

          {items.length > 1 && (
            <button
              type="button"
              onClick={() => onChangeIndex((activeIndex + 1) % items.length)}
              aria-label="Další obrázek"
              className="hidden sm:inline-flex items-center justify-center w-11 h-11 rounded-md bg-[#141211]/70 text-white hover:bg-[#141211] border border-white/15 ml-3 shrink-0 focus-visible:outline-2 focus-visible:outline-white transition-colors"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          )}
        </div>

        {current.caption && (
          <p className="mt-4 text-sm text-[#FAF9F7]/85 text-center max-w-2xl">
            {current.caption}
          </p>
        )}

        {items.length > 1 && (
          <div className="flex sm:hidden items-center gap-3 mt-4">
            <button
              type="button"
              onClick={() => onChangeIndex((activeIndex - 1 + items.length) % items.length)}
              className="px-4 py-2.5 text-sm font-medium text-white bg-white/10 rounded-md whitespace-nowrap"
            >
              Předchozí
            </button>
            <button
              type="button"
              onClick={() => onChangeIndex((activeIndex + 1) % items.length)}
              className="px-4 py-2.5 text-sm font-medium text-white bg-white/10 rounded-md whitespace-nowrap"
            >
              Další
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
