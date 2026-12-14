import { createClient } from '@supabase/supabase-js';

const supabaseUrl =
  import.meta.env.VITE_SUPABASE_URL || 'https://nbsqolvscfxxrmprsnpk.supabase.co';
const supabaseKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  'sb_publishable_koL3ltrYdiGQRCiYstvPuA_9qN5iUHj';

export const supabase = createClient(supabaseUrl, supabaseKey);
