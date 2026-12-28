import { createClient } from "@supabase/supabase-js";

const supabaseUrl = "https://rblapkgqquatzklelwpl.supabase.co";
const supabaseKey = "sb_publishable_HTKEDK39hSRDk91tAaZ-_g_yeFnJYCM";

export const supabase = createClient(supabaseUrl, supabaseKey);
