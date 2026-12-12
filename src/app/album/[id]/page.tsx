'use client';

import { Suspense, useEffect, useState, useCallback, useMemo } from 'react';
import { useParams } from 'next/navigation';
import { User } from '@supabase/supabase-js';
import { supabase, Album, Photo } from '@/lib/supabase';
import Navbar from '@/components/Navbar';
import AuthModal from '@/components/AuthModal';
import UploadModal from '@/components/UploadModal';
import PhotoLightbox from '@/components/PhotoLightbox';
import ExhibitionSlideshow from '@/components/ExhibitionSlideshow';
import Link from 'next/link';
import {
  ArrowLeft,
  Upload,
  Play,
  Share2,
  Search,
  Heart,
  Camera,
  Check,
  Globe,
  Lock,
} from 'lucide-react';

function AlbumDetailContent() {
  const params = useParams();
  const albumId = params.id as string;

  const [user, setUser] = useState<User | null>(null);
  const [album, setAlbum] = useState<Album | null>(null);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [loading, setLoading] = useState(true);

  // Filter & Pencarian
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedContributor, setSelectedContributor] = useState('ALL');
  const [sortBy, setSortBy] = useState<'newest' | 'popular'>('newest');

  // Modal & Interaksi
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [isExhibitionOpen, setIsExhibitionOpen] = useState(false);
  const [activePhotoIndex, setActivePhotoIndex] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);

  const fetchData = useCallback(async () => {
    if (!albumId) return;
    setLoading(true);
    const { data: albumData } = await supabase
      .from('albums')
      .select('*')
      .eq('id', albumId)
      .single();

    if (albumData) setAlbum(albumData);

    const { data: photosData } = await supabase
      .from('photos')
      .select('*')
      .eq('album_id', albumId)
      .order('created_at', { ascending: false });

    if (photosData) setPhotos(photosData);
    setLoading(false);
  }, [albumId]);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data.user));
    fetchData();

    const { data: listener } = supabase.auth.onAuthStateChange((_e, session) => {
      setUser(session?.user ?? null);
    });

    const channel = supabase
      .channel(`album-${albumId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'photos', filter: `album_id=eq.${albumId}` },
        () => fetchData()
      )
      .subscribe();

    return () => {
      listener.subscription.unsubscribe();
      supabase.removeChannel(channel);
    };
  }, [albumId, fetchData]);

  const contributors = useMemo(() => {
    const names = new Set(photos.map((p) => p.contributor_name));
    return Array.from(names);
  }, [photos]);

  const filteredPhotos = useMemo(() => {
    return photos
      .filter((p) => {
        const matchesContributor =
          selectedContributor === 'ALL' || p.contributor_name === selectedContributor;
        const q = searchQuery.toLowerCase();
        const matchesSearch =
          !q ||
          (p.caption && p.caption.toLowerCase().includes(q)) ||
          p.contributor_name.toLowerCase().includes(q);
        return matchesContributor && matchesSearch;
      })
      .sort((a, b) => {
        if (sortBy === 'popular') return (b.likes_count || 0) - (a.likes_count || 0);
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      });
  }, [photos, selectedContributor, searchQuery, sortBy]);

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading && !album) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center text-zinc-400">
        Memuat ruang galeri Lumina...
      </div>
    );
  }

  if (!album) {
    return (
      <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center text-zinc-300 p-4">
        <p className="text-lg font-semibold mb-3">Album tidak ditemukan atau bersifat privat.</p>
        <Link href="/" className="text-amber-400 hover:underline text-sm">
          ← Kembali ke Beranda Lumina
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <Navbar
        user={user}
        onOpenAuth={() => setIsAuthOpen(true)}
        onOpenCreateAlbum={() => (window.location.href = '/')}
      />

      {/* Header Album */}
      <div className="border-b border-zinc-900 bg-zinc-900/40">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-amber-400 mb-4 transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Semua Album</span>
          </Link>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-zinc-800 px-2.5 py-0.5 text-[11px] text-zinc-300">
                  {album.is_public ? (
                    <Globe className="h-3 w-3 text-emerald-400" />
                  ) : (
                    <Lock className="h-3 w-3 text-amber-400" />
                  )}
                  {album.is_public ? 'Pameran Publik' : 'Privat'}
                </span>
                <span className="text-xs text-zinc-500">Kurator: {album.owner_name}</span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-extrabold text-white">{album.title}</h1>
              {album.description && (
                <p className="mt-2 max-w-2xl text-sm text-zinc-400">{album.description}</p>
              )}
            </div>

            {/* Tombol Aksi Utama Album */}
            <div className="flex flex-wrap items-center gap-2.5">
              {photos.length > 0 && (
                <button
                  onClick={() => setIsExhibitionOpen(true)}
                  className="flex items-center gap-2 rounded-xl border border-amber-400/40 bg-amber-400/10 px-4 py-2.5 text-xs sm:text-sm font-semibold text-amber-300 hover:bg-amber-400 hover:text-zinc-950 transition"
                >
                  <Play className="h-4 w-4" />
                  <span>Mode Pameran</span>
                </button>
              )}

              <button
                onClick={handleShare}
                className="flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2.5 text-xs sm:text-sm font-medium text-zinc-200 hover:bg-zinc-800 transition"
              >
                {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Share2 className="h-4 w-4" />}
                <span>{copied ? 'Link Disalin' : 'Bagikan Link'}</span>
              </button>

              <button
                onClick={() => (user ? setIsUploadOpen(true) : setIsAuthOpen(true))}
                className="flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-xs sm:text-sm font-semibold text-zinc-950 hover:bg-amber-300 transition shadow-lg shadow-amber-400/10"
              >
                <Upload className="h-4 w-4" />
                <span>{user ? 'Upload Foto' : 'Masuk untuk Upload'}</span>
              </button>
            </div>
          </div>

          {/* Bar Pencarian & Filter Cerdas */}
          <div className="mt-8 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
              <input
                type="text"
                placeholder="Cari caption foto atau nama kontributor..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-xl bg-zinc-950 border border-zinc-800 pl-10 pr-4 py-2.5 text-xs sm:text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </div>

            <select
              value={selectedContributor}
              onChange={(e) => setSelectedContributor(e.target.value)}
              className="rounded-xl bg-zinc-950 border border-zinc-800 px-3.5 py-2.5 text-xs sm:text-sm text-zinc-300 focus:border-amber-400 focus:outline-none"
            >
              <option value="ALL">Semua Kontributor ({contributors.length})</option>
              {contributors.map((name) => (
                <option key={name} value={name}>
                  Karya: {name}
                </option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'newest' | 'popular')}
              className="rounded-xl bg-zinc-950 border border-zinc-800 px-3.5 py-2.5 text-xs sm:text-sm text-zinc-300 focus:border-amber-400 focus:outline-none"
            >
              <option value="newest">Urutkan: Terbaru</option>
              <option value="popular">Urutkan: Paling Disukai</option>
            </select>
          </div>
        </div>
      </div>

      {/* Masonry Grid Galeri Foto */}
      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        {filteredPhotos.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-zinc-800 bg-zinc-900/20 p-14 text-center">
            <Camera className="mx-auto h-12 w-12 text-zinc-600 mb-3" />
            <h3 className="text-base font-semibold text-zinc-200 mb-1">
              {photos.length === 0 ? 'Album ini masih kosong' : 'Tidak ada foto yang cocok'}
            </h3>
            <p className="text-sm text-zinc-500 mb-5">
              {photos.length === 0
                ? 'Jadilah yang pertama mengunggah foto ke album kolaboratif ini.'
                : 'Coba ubah kata kunci pencarian atau filter kontributor.'}
            </p>
            {photos.length === 0 && (
              <button
                onClick={() => (user ? setIsUploadOpen(true) : setIsAuthOpen(true))}
                className="rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-amber-300 transition"
              >
                + Unggah Foto Pertama
              </button>
            )}
          </div>
        ) : (
          <div className="columns-1 sm:columns-2 lg:columns-3 xl:columns-4 gap-4 space-y-4">
            {filteredPhotos.map((photo, idx) => (
              <div
                key={photo.id}
                onClick={() => setActivePhotoIndex(idx)}
                className="group relative break-inside-avoid overflow-hidden rounded-2xl border border-zinc-800/80 bg-zinc-900 cursor-pointer"
              >
                <img
                  src={photo.image_url}
                  alt={photo.caption || 'Foto Lumina'}
                  loading="lazy"
                  className="w-full h-auto object-cover group-hover:scale-105 transition duration-500"
                />

                {/* Overlay Hover & Kredit Kontributor */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition duration-300 flex flex-col justify-end p-4">
                  {photo.caption && (
                    <p className="text-xs sm:text-sm font-medium text-white line-clamp-2 mb-2">
                      {photo.caption}
                    </p>
                  )}

                  <div className="flex items-center justify-between text-[11px] text-zinc-300">
                    <span className="inline-flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-0.5 border border-white/10">
                      <Camera className="h-3 w-3 text-amber-400" />
                      {photo.contributor_name}
                    </span>

                    <span className="inline-flex items-center gap-1 font-semibold text-rose-400">
                      <Heart className="h-3.5 w-3.5 fill-rose-500 text-rose-500" />
                      {photo.likes_count || 0}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Modals */}
      <AuthModal isOpen={isAuthOpen} onClose={() => setIsAuthOpen(false)} />

      {user && (
        <UploadModal
          isOpen={isUploadOpen}
          onClose={() => setIsUploadOpen(false)}
          albumId={album.id}
          user={user}
          onUploadSuccess={fetchData}
        />
      )}

      <PhotoLightbox
        photo={activePhotoIndex !== null ? filteredPhotos[activePhotoIndex] : null}
        user={user}
        isAlbumOwner={user?.id === album.owner_id}
        onClose={() => setActivePhotoIndex(null)}
        onNext={() =>
          setActivePhotoIndex((prev) =>
            prev !== null ? (prev + 1) % filteredPhotos.length : null
          )
        }
        onPrev={() =>
          setActivePhotoIndex((prev) =>
            prev !== null ? (prev - 1 + filteredPhotos.length) % filteredPhotos.length : null
          )
        }
        onPhotoUpdated={fetchData}
      />

      <ExhibitionSlideshow
        photos={filteredPhotos}
        albumTitle={album.title}
        isOpen={isExhibitionOpen}
        onClose={() => setIsExhibitionOpen(false)}
      />
    </div>
  );
}

export default function AlbumDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-zinc-950 flex items-center justify-center text-zinc-400">
          Memuat ruang galeri Lumina...
        </div>
      }
    >
      <AlbumDetailContent />
    </Suspense>
  );
}