'use client';

import { useEffect, useState } from 'react';
import { Photo } from '@/lib/supabase';
import { X, Play, Pause, Camera, Sparkles } from 'lucide-react';

interface ExhibitionSlideshowProps {
  photos: Photo[];
  albumTitle: string;
  isOpen: boolean;
  onClose: () => void;
}

export default function ExhibitionSlideshow({
  photos,
  albumTitle,
  isOpen,
  onClose,
}: ExhibitionSlideshowProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);

  useEffect(() => {
    if (!isOpen || !isPlaying || photos.length <= 1) return;

    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % photos.length);
    }, 4500);

    return () => clearInterval(timer);
  }, [isOpen, isPlaying, photos.length]);

  if (!isOpen || photos.length === 0) return null;

  const activePhoto = photos[currentIndex];

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-between bg-black text-white select-none">
      {/* Header Pameran */}
      <div className="relative z-20 flex items-center justify-between p-5 bg-gradient-to-b from-black/80 to-transparent">
        <div className="flex items-center gap-2.5">
          <Sparkles className="h-5 w-5 text-amber-400" />
          <div>
            <p className="text-[11px] uppercase tracking-widest text-amber-400 font-semibold">
              Lumina Exhibition Mode
            </p>
            <h2 className="text-base sm:text-lg font-bold">{albumTitle}</h2>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsPlaying(!isPlaying)}
            className="flex items-center gap-1.5 rounded-full bg-white/10 backdrop-blur-md px-4 py-2 text-xs font-medium hover:bg-white/20 transition"
          >
            {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            <span>{isPlaying ? 'Jeda' : 'Putar'}</span>
          </button>

          <button
            onClick={onClose}
            className="rounded-full bg-white/10 p-2 hover:bg-white/20 transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Kanvas Foto Sinematik */}
      <div className="relative flex-1 flex items-center justify-center overflow-hidden px-4">
        <img
          key={activePhoto.id}
          src={activePhoto.image_url}
          alt={activePhoto.caption || 'Pameran Lumina'}
          className="max-h-[76vh] max-w-full object-contain rounded-lg shadow-2xl transition-all duration-700 animate-fadeIn"
        />
      </div>

      {/* Footer Caption & Kredit */}
      <div className="relative z-20 p-6 bg-gradient-to-t from-black/90 via-black/60 to-transparent">
        <div className="mx-auto max-w-4xl flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs text-amber-400 font-medium mb-1">
              <Camera className="h-3.5 w-3.5" />
              <span>Difoto oleh {activePhoto.contributor_name}</span>
            </div>
            <p className="text-base sm:text-xl font-medium text-zinc-100">
              {activePhoto.caption || albumTitle}
            </p>
          </div>

          <div className="text-xs text-zinc-400 font-mono">
            {currentIndex + 1} / {photos.length}
          </div>
        </div>

        {/* Indikator Slide */}
        <div className="mx-auto max-w-4xl mt-4 flex gap-1.5">
          {photos.map((p, idx) => (
            <button
              key={p.id}
              onClick={() => setCurrentIndex(idx)}
              className={`h-1 flex-1 rounded-full transition-all ${
                idx === currentIndex ? 'bg-amber-400' : 'bg-white/20 hover:bg-white/40'
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}