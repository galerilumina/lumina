'use client';

import { useEffect, useState, useCallback } from 'react';
import { User } from '@supabase/supabase-js';
import { supabase, Photo, PhotoComment } from '@/lib/supabase';
import {
  X,
  Heart,
  Download,
  Send,
  Camera,
  ChevronLeft,
  ChevronRight,
  Trash2,
} from 'lucide-react';

interface PhotoLightboxProps {
  photo: Photo | null;
  user: User | null;
  isAlbumOwner: boolean;
  onClose: () => void;
  onNext: () => void;
  onPrev: () => void;
  onPhotoUpdated: () => void;
}

export default function PhotoLightbox({
  photo,
  user,
  isAlbumOwner,
  onClose,
  onNext,
  onPrev,
  onPhotoUpdated,
}: PhotoLightboxProps) {
  const [comments, setComments] = useState<PhotoComment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [guestName, setGuestName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [likedLocally, setLikedLocally] = useState(false);

  const fetchComments = useCallback(async () => {
    if (!photo) return;
    const { data } = await supabase
      .from('comments')
      .select('*')
      .eq('photo_id', photo.id)
      .order('created_at', { ascending: true });

    if (data) setComments(data);
  }, [photo]);

  useEffect(() => {
    setLikedLocally(false);
    fetchComments();
  }, [photo, fetchComments]);

  if (!photo) return null;

  const handleLike = async () => {
    if (likedLocally) return;
    setLikedLocally(true);
    await supabase
      .from('photos')
      .update({ likes_count: (photo.likes_count || 0) + 1 })
      .eq('id', photo.id);
    onPhotoUpdated();
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    setSubmitting(true);

    const authorName = user
      ? user.user_metadata?.full_name || user.email?.split('@')[0] || 'Anggota'
      : guestName.trim() || 'Pengunjung Pameran';

    const { error } = await supabase.from('comments').insert({
      photo_id: photo.id,
      author_name: authorName,
      content: newComment.trim(),
    });

    setSubmitting(false);
    if (!error) {
      setNewComment('');
      fetchComments();
    }
  };

  const handleDownload = async () => {
    const response = await fetch(photo.image_url);
    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lumina-${photo.contributor_name}-${photo.id.slice(0, 6)}.jpg`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  };

  const handleDeletePhoto = async () => {
    if (!confirm('Hapus foto ini dari album?')) return;
    await supabase.from('photos').delete().eq('id', photo.id);
    onPhotoUpdated();
    onClose();
  };

  const canDelete = user && (user.id === photo.contributor_id || isAlbumOwner);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-2 sm:p-6">
      <div className="relative flex flex-col lg:flex-row w-full max-w-6xl max-h-[92vh] overflow-hidden rounded-2xl bg-zinc-900 border border-zinc-800 shadow-2xl">
        {/* Tombol Tutup */}
        <button
          onClick={onClose}
          className="absolute right-3 top-3 z-20 rounded-full bg-black/60 p-2 text-zinc-200 hover:bg-black hover:text-white transition"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Area Foto Utama */}
        <div className="relative flex-1 flex items-center justify-center bg-black min-h-[45vh] lg:min-h-[80vh]">
          <button
            onClick={onPrev}
            className="absolute left-3 rounded-full bg-black/50 p-2 text-white hover:bg-black/80 transition"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>

          <img
            src={photo.image_url}
            alt={photo.caption || 'Foto Lumina'}
            className="max-h-[55vh] lg:max-h-[88vh] w-auto object-contain"
          />

          <button
            onClick={onNext}
            className="absolute right-3 rounded-full bg-black/50 p-2 text-white hover:bg-black/80 transition"
          >
            <ChevronRight className="h-6 w-6" />
          </button>

          {/* Watermark Kredit Kontributor */}
          <div className="absolute bottom-3 left-3 flex items-center gap-1.5 rounded-full bg-black/65 backdrop-blur-md px-3 py-1 text-xs text-zinc-200 border border-white/10">
            <Camera className="h-3.5 w-3.5 text-amber-400" />
            <span>Karya: {photo.contributor_name}</span>
          </div>
        </div>

        {/* Panel Kanan: Detail, Like, Download & Komentar */}
        <div className="w-full lg:w-96 flex flex-col justify-between bg-zinc-900 border-t lg:border-t-0 lg:border-l border-zinc-800 max-h-[45vh] lg:max-h-[92vh]">
          <div className="p-5 border-b border-zinc-800">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-amber-400">
                @{photo.contributor_name}
              </span>
              <span className="text-[11px] text-zinc-500">
                {new Date(photo.created_at).toLocaleDateString('id-ID', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
              </span>
            </div>

            <p className="text-sm text-zinc-200 leading-relaxed">
              {photo.caption || 'Tanpa keterangan tambahan.'}
            </p>

            {/* Tombol Interaksi */}
            <div className="mt-4 flex items-center gap-2">
              <button
                onClick={handleLike}
                className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  likedLocally
                    ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                    : 'bg-zinc-800 text-zinc-200 hover:bg-zinc-700'
                }`}
              >
                <Heart className={`h-4 w-4 ${likedLocally ? 'fill-rose-500 text-rose-500' : ''}`} />
                <span>{(photo.likes_count || 0) + (likedLocally ? 1 : 0)} Suka</span>
              </button>

              <button
                onClick={handleDownload}
                className="flex items-center gap-1.5 rounded-xl bg-zinc-800 px-3.5 py-2 text-xs font-semibold text-zinc-200 hover:bg-amber-400 hover:text-zinc-950 transition"
              >
                <Download className="h-4 w-4" />
                <span>Unduh</span>
              </button>

              {canDelete && (
                <button
                  onClick={handleDeletePhoto}
                  title="Hapus Foto"
                  className="ml-auto rounded-xl bg-zinc-800 p-2 text-zinc-400 hover:bg-red-500/20 hover:text-red-400 transition"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {/* Daftar Komentar */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {comments.length === 0 ? (
              <p className="text-center text-xs text-zinc-500 py-6">
                Belum ada komentar. Jadilah yang pertama mengapresiasi foto ini!
              </p>
            ) : (
              comments.map((c) => (
                <div key={c.id} className="rounded-xl bg-zinc-950/70 p-3 border border-zinc-800/70">
                  <div className="text-xs font-semibold text-amber-300 mb-0.5">{c.author_name}</div>
                  <p className="text-xs text-zinc-300">{c.content}</p>
                </div>
              ))
            )}
          </div>

          {/* Form Kirim Komentar */}
          <form onSubmit={handleAddComment} className="p-3 border-t border-zinc-800 space-y-2 bg-zinc-950/50">
            {!user && (
              <input
                type="text"
                placeholder="Nama kamu (opsional)"
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                className="w-full rounded-lg bg-zinc-900 border border-zinc-800 px-3 py-1.5 text-xs text-white focus:border-amber-400 focus:outline-none"
              />
            )}
            <div className="flex gap-2">
              <input
                type="text"
                required
                placeholder="Tulis komentar..."
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                className="flex-1 rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
              />
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-amber-400 px-3 py-2 text-zinc-950 hover:bg-amber-300 transition"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}