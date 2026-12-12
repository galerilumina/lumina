'use client';

import { useEffect, useState, useCallback } from 'react';
import { User } from '@supabase/supabase-js';
import { supabase, Album } from '@/lib/supabase';
import Navbar from '@/components/Navbar';
import AuthModal from '@/components/AuthModal';
import Link from 'next/link';
import { Globe, Lock, Share2, FolderHeart, Sparkles, X, Check, Trash2 } from 'lucide-react';

export default function HomePage() {
  const [user, setUser] = useState<User | null>(null);
  const [albums, setAlbums] = useState<Album[]>([]);
  const [loading, setLoading] = useState(true);

  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  // State Form Buat Album
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [creating, setCreating] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const fetchAlbums = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('albums')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && data) {
      setAlbums(data);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user);
      fetchAlbums();
    });

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      fetchAlbums();
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, [fetchAlbums]);

  const handleCreateAlbum = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !title.trim()) return;
    setCreating(true);

    const ownerName = user.user_metadata?.full_name || user.email?.split('@')[0] || 'Owner';

    const { error } = await supabase.from('albums').insert({
      title: title.trim(),
      description: description.trim() || null,
      is_public: isPublic,
      owner_id: user.id,
      owner_name: ownerName,
    });

    setCreating(false);
    if (!error) {
      setTitle('');
      setDescription('');
      setIsPublic(true);
      setIsCreateOpen(false);
      fetchAlbums();
    }
  };

  const togglePrivacy = async (album: Album) => {
    const { error } = await supabase
      .from('albums')
      .update({ is_public: !album.is_public })
      .eq('id', album.id);

    if (!error) fetchAlbums();
  };

  const handleDeleteAlbum = async (id: string) => {
    if (!confirm('Hapus album ini beserta seluruh foto di dalamnya?')) return;
    const { error } = await supabase.from('albums').delete().eq('id', id);
    if (!error) fetchAlbums();
  };

  const copyShareLink = (albumId: string) => {
    const url = `${window.location.origin}/album/${albumId}`;
    navigator.clipboard.writeText(url);
    setCopiedId(albumId);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <Navbar
        user={user}
        onOpenAuth={() => setIsAuthOpen(true)}
        onOpenCreateAlbum={() => setIsCreateOpen(true)}
      />

      {/* Hero Section Pameran Lumina */}
      <section className="relative overflow-hidden border-b border-zinc-900 bg-gradient-to-b from-zinc-900/60 to-zinc-950 py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/20 bg-amber-400/10 px-3.5 py-1 text-xs font-medium text-amber-300 mb-4">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Ruang Pameran & Kolaborasi Foto</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white mb-4">
            Kumpulkan Momen Bersama, <br className="hidden sm:block" />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-amber-400 to-orange-400">
              Pamerkan dalam Satu Cahaya.
            </span>
          </h1>
          <p className="mx-auto max-w-2xl text-sm sm:text-base text-zinc-400">
            Buat album kolaboratif untuk acara, perjalanan, atau komunitas. Atur visibilitas secara privat atau buka untuk pameran publik dalam satu klik.
          </p>
        </div>
      </section>

      {/* Daftar Album */}
      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg sm:text-xl font-bold text-white">
            {user ? 'Semua Ruang Album & Pameran' : 'Pameran Album Publik'}
          </h2>
          <span className="text-xs text-zinc-500">{albums.length} Album tersedia</span>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-52 rounded-2xl bg-zinc-900/60 animate-pulse border border-zinc-800/60" />
            ))}
          </div>
        ) : albums.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-zinc-800 bg-zinc-900/30 p-12 text-center">
            <FolderHeart className="mx-auto h-12 w-12 text-zinc-600 mb-3" />
            <h3 className="text-base font-semibold text-zinc-200 mb-1">Belum ada album di Lumina</h3>
            <p className="text-sm text-zinc-500 mb-5">
              {user
                ? 'Mulai buat album pertama kamu untuk mengunggah dan memamerkan foto.'
                : 'Masuk atau daftar untuk mulai membuat ruang album kolaboratif pertama.'}
            </p>
            <button
              onClick={() => (user ? setIsCreateOpen(true) : setIsAuthOpen(true))}
              className="rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-amber-300 transition"
            >
              {user ? '+ Buat Album Pertama' : 'Masuk untuk Mulai'}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {albums.map((album) => {
              const isOwner = user?.id === album.owner_id;
              return (
                <div
                  key={album.id}
                  className="group flex flex-col justify-between rounded-2xl border border-zinc-800/90 bg-zinc-900/50 p-5 hover:border-amber-400/40 hover:bg-zinc-900 transition"
                >
                  <div>
                    {/* Lencana Privat / Publik */}
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium ${
                          album.is_public
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                            : 'bg-zinc-800 text-zinc-300 border border-zinc-700'
                        }`}
                      >
                        {album.is_public ? <Globe className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
                        {album.is_public ? 'Pameran Publik' : 'Privat Kolaboratif'}
                      </span>

                      {isOwner && (
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => togglePrivacy(album)}
                            title="Ubah status Publik/Privat"
                            className="rounded-lg px-2 py-1 text-[11px] text-zinc-400 hover:bg-zinc-800 hover:text-amber-300 transition"
                          >
                            Ubah Akses
                          </button>
                          <button
                            onClick={() => handleDeleteAlbum(album.id)}
                            title="Hapus Album"
                            className="rounded-lg p-1.5 text-zinc-500 hover:bg-red-500/10 hover:text-red-400 transition"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    <Link href={`/album/${album.id}`} className="block">
                      <h3 className="text-lg font-bold text-white group-hover:text-amber-300 transition line-clamp-1">
                        {album.title}
                      </h3>
                      <p className="mt-1.5 text-sm text-zinc-400 line-clamp-2 min-h-[2.5rem]">
                        {album.description || 'Koleksi momen bersama di Lumina.'}
                      </p>
                    </Link>
                  </div>

                  {/* Footer Kartu Album */}
                  <div className="mt-5 pt-4 border-t border-zinc-800/80 flex items-center justify-between">
                    <span className="text-xs text-zinc-500">
                      Kurator: <strong className="text-zinc-300">{album.owner_name}</strong>
                    </span>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => copyShareLink(album.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-300 hover:border-zinc-700 hover:text-white transition"
                      >
                        {copiedId === album.id ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-400" />
                            <span className="text-emerald-400">Tersalin</span>
                          </>
                        ) : (
                          <>
                            <Share2 className="h-3.5 w-3.5" />
                            <span>Bagikan</span>
                          </>
                        )}
                      </button>

                      <Link
                        href={`/album/${album.id}`}
                        className="rounded-lg bg-zinc-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-400 hover:text-zinc-950 transition"
                      >
                        Buka Galeri
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Modal Buat Album Baru */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="relative w-full max-w-md rounded-2xl bg-zinc-900 border border-zinc-800 p-6 shadow-2xl">
            <button
              onClick={() => setIsCreateOpen(false)}
              className="absolute right-4 top-4 rounded-full p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>

            <h2 className="text-xl font-bold text-white mb-1">Buat Ruang Album Baru</h2>
            <p className="text-xs text-zinc-400 mb-5">
              Tentukan nama album dan apakah bisa dilihat pengunjung umum.
            </p>

            <form onSubmit={handleCreateAlbum} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">Judul Album</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Liburan Bandung 2026 / Pameran Jalanan"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-4 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">
                  Deskripsi Singkat (Opsional)
                </label>
                <textarea
                  rows={2}
                  placeholder="Ceritakan sedikit tentang tema album ini..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-4 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
                />
              </div>

              {/* Pilihan Privat vs Publik */}
              <div className="grid grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setIsPublic(true)}
                  className={`flex flex-col items-start rounded-xl border p-3 text-left transition ${
                    isPublic
                      ? 'border-amber-400 bg-amber-400/10 text-white'
                      : 'border-zinc-800 bg-zinc-950 text-zinc-400'
                  }`}
                >
                  <Globe className="h-4 w-4 mb-1.5 text-emerald-400" />
                  <span className="text-xs font-semibold">Pameran Publik</span>
                  <span className="text-[10px] text-zinc-400 mt-0.5">
                    Siapa pun yang punya link bisa melihat
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsPublic(false)}
                  className={`flex flex-col items-start rounded-xl border p-3 text-left transition ${
                    !isPublic
                      ? 'border-amber-400 bg-amber-400/10 text-white'
                      : 'border-zinc-800 bg-zinc-950 text-zinc-400'
                  }`}
                >
                  <Lock className="h-4 w-4 mb-1.5 text-amber-400" />
                  <span className="text-xs font-semibold">Privat</span>
                  <span className="text-[10px] text-zinc-400 mt-0.5">
                    Hanya terlihat oleh pemilik & anggota
                  </span>
                </button>
              </div>

              <button
                type="submit"
                disabled={creating}
                className="w-full rounded-xl bg-amber-400 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-amber-300 transition disabled:opacity-50"
              >
                {creating ? 'Menyimpan...' : 'Buat Album Sekarang'}
              </button>
            </form>
          </div>
        </div>
      )}

      <AuthModal isOpen={isAuthOpen} onClose={() => setIsAuthOpen(false)} />
    </div>
  );
}