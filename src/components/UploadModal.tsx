'use client';

import { useState } from 'react';
import { User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { X, UploadCloud, Loader2, ImagePlus } from 'lucide-react';

interface UploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  albumId: string;
  user: User;
  onUploadSuccess: () => void;
}

// Fungsi kompresi ringan agar kuota Supabase Storage awet namun foto tetap tajam
async function compressImage(file: File): Promise<Blob> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 1920;
        let width = img.width;
        let height = img.height;

        if (width > MAX_WIDTH) {
          height = Math.round((height * MAX_WIDTH) / width);
          width = MAX_WIDTH;
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, width, height);

        canvas.toBlob(
          (blob) => {
            resolve(blob || file);
          },
          'image/jpeg',
          0.85
        );
      };
    };
  });
}

export default function UploadModal({
  isOpen,
  onClose,
  albumId,
  user,
  onUploadSuccess,
}: UploadModalProps) {
  const [files, setFiles] = useState<File[]>([]);
  const [caption, setCaption] = useState('');
  const [uploading, setUploading] = useState(false);
  const [progressText, setProgressText] = useState('');

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setFiles(Array.from(e.target.files));
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (files.length === 0) return;

    setUploading(true);
    const contributorName =
      user.user_metadata?.full_name || user.email?.split('@')[0] || 'Kontributor';

    try {
      for (let i = 0; i < files.length; i++) {
        setProgressText(`Mengunggah foto ${i + 1} dari ${files.length}...`);
        const file = files[i];
        const compressedBlob = await compressImage(file);
        const fileName = `${albumId}/${Date.now()}-${Math.random().toString(36).substring(2, 8)}.jpg`;

        const { error: uploadError } = await supabase.storage
          .from('lumina-photos')
          .upload(fileName, compressedBlob, { contentType: 'image/jpeg' });

        if (uploadError) throw uploadError;

        const { data: publicUrlData } = supabase.storage
          .from('lumina-photos')
          .getPublicUrl(fileName);

        const { error: dbError } = await supabase.from('photos').insert({
          album_id: albumId,
          image_url: publicUrlData.publicUrl,
          caption: caption.trim() || null,
          contributor_id: user.id,
          contributor_name: contributorName,
        });

        if (dbError) throw dbError;
      }

      setFiles([]);
      setCaption('');
      onUploadSuccess();
      onClose();
    } catch (err) {
      alert('Gagal mengunggah beberapa foto. Pastikan ukuran file wajar dan koneksi stabil.');
      console.error(err);
    } finally {
      setUploading(false);
      setProgressText('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="relative w-full max-w-lg rounded-2xl bg-zinc-900 border border-zinc-800 p-6 text-zinc-100 shadow-2xl">
        <button
          onClick={onClose}
          disabled={uploading}
          className="absolute right-4 top-4 rounded-full p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>

        <h2 className="text-xl font-bold mb-1">Kontribusi Foto ke Album</h2>
        <p className="text-xs text-zinc-400 mb-5">
          Pilih satu atau beberapa foto sekaligus. Kredit namamu akan otomatis terpasang.
        </p>

        <form onSubmit={handleUpload} className="space-y-4">
          <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-zinc-700 bg-zinc-950/70 p-8 text-center cursor-pointer hover:border-amber-400 transition">
            <ImagePlus className="h-10 w-10 text-amber-400 mb-2" />
            <span className="text-sm font-semibold text-zinc-200">
              {files.length > 0
                ? `${files.length} foto siap diunggah`
                : 'Klik untuk memilih foto dari HP atau Laptop'}
            </span>
            <span className="text-xs text-zinc-500 mt-1">
              Mendukung JPG, PNG, WebP (Multi-select)
            </span>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={handleFileChange}
              className="hidden"
            />
          </label>

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1">
              Cerita / Caption Foto (Opsional)
            </label>
            <input
              type="text"
              placeholder="Contoh: Momen matahari terbenam di puncak..."
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-4 py-2.5 text-sm focus:border-amber-400 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={uploading || files.length === 0}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-amber-400 py-3 text-sm font-semibold text-zinc-950 hover:bg-amber-300 transition disabled:opacity-50"
          >
            {uploading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>{progressText}</span>
              </>
            ) : (
              <>
                <UploadCloud className="h-4 w-4" />
                <span>Unggah Sekarang</span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}