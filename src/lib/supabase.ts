import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://jvqfxygppbsphcoenybe.supabase.co';
const supabaseKey = 'sb_publishable_y_zEI_kMRg48ihst0NnIBQ_EnMxsDvf';

export const supabase = createClient(supabaseUrl, supabaseKey);
