import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface Album {
  id: string;
  title: string;
  description: string | null;
  is_public: boolean;
  owner_id: string;
  owner_name: string;
  invite_code: string;
  created_at: string;
}

export interface Photo {
  id: string;
  album_id: string;
  image_url: string;
  caption: string | null;
  contributor_id: string | null;
  contributor_name: string;
  likes_count: number;
  created_at: string;
}

export interface PhotoComment {
  id: string;
  photo_id: string;
  author_name: string;
  content: string;
  created_at: string;
}