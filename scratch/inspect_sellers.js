const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

async function run() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL.trim();
  const supabaseKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY).trim();
  const supabase = createClient(supabaseUrl, supabaseKey);

  const { data: profiles, error: pErr } = await supabase.from('profiles').select('*').eq('role', 'seller');
  console.log("Seller Profiles:", profiles);

  const { data: sellerProfiles, error: spErr } = await supabase.from('seller_profiles').select('*');
  console.log("Seller Details:", sellerProfiles);
}

run();
