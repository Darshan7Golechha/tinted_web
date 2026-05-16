const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

async function checkConnection() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL.trim();
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY.trim();

  console.log(`Checking connection to: ${supabaseUrl}...`);

  const supabase = createClient(supabaseUrl, supabaseKey);

  try {
    // Check Auth service (usually always up)
    const { data: authData, error: authError } = await supabase.auth.getSession();
    
    if (authError) {
      console.error('❌ Auth Check Failed:', authError.message);
    } else {
      console.log('✅ Auth Service: REACHABLE');
    }

    // Check Database (Profiles table)
    const { data, error } = await supabase.from('profiles').select('*').limit(1);

    if (error) {
      if (error.code === 'PGRST116' || error.code === '42P01') {
        console.log('✅ Database Service: REACHABLE (Table "profiles" does not exist yet - need to run migrations)');
      } else {
        console.error('❌ Database Check Failed:', error.message, error.code);
      }
    } else {
      console.log('✅ Database Service: REACHABLE and table "profiles" found!');
    }
  } catch (err) {
    console.error('❌ Connection script crashed:', err.message);
  }
}

checkConnection();
