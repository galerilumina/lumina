'use client';

import { User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { Aperture, Plus, LogOut, LogIn } from 'lucide-react';
import Link from 'next/link';

interface NavbarProps {
  user: User | null;
  onOpenAuth: () => void;
  onOpenCreateAlbum: () => void;
}

export default function Navbar({ user, onOpenAuth, onOpenCreateAlbum }: NavbarProps) {
  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  const displayName = user?.user_metadata?.full_name || user?.email?.split('@')[0];

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-800/80 bg-zinc-950/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Logo Lumina */}
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-amber-500 to-amber-300 text-zinc-950 shadow-lg shadow-amber-500/20 group-hover:scale-105 transition">
            <Aperture className="h-5 w-5" />
          </div>
          <div>
            <span className="text-lg font-bold tracking-tight text-white">Lumina</span>
            <span className="hidden sm:inline-block ml-2 rounded-full bg-zinc-800 px-2 py-0.5 text-[10px] font-medium text-zinc-400">
              Collaborative Gallery
            </span>
          </div>
        </Link>

        {/* Tombol Aksi */}
        <div className="flex items-center gap-2 sm:gap-3">
          {user ? (
            <>
              <button
                onClick={onOpenCreateAlbum}
                className="flex items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-xs sm:text-sm font-semibold text-zinc-950 hover:bg-amber-300 transition shadow-md shadow-amber-400/10"
              >
                <Plus className="h-4 w-4" />
                <span>Buat Album</span>
              </button>

              <div className="hidden md:flex items-center gap-2 rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-1.5 text-xs text-zinc-300">
                <span className="h-2 w-2 rounded-full bg-emerald-400"></span>
                <span>{displayName}</span>
              </div>

              <button
                onClick={handleLogout}
                title="Keluar"
                className="rounded-xl border border-zinc-800 bg-zinc-900 p-2 text-zinc-400 hover:text-white hover:bg-zinc-800 transition"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <button
              onClick={onOpenAuth}
              className="flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-zinc-950 hover:bg-zinc-200 transition"
            >
              <LogIn className="h-4 w-4" />
              <span>Masuk / Daftar</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}