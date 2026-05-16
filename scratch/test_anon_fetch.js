require('dotenv').config({ path: '.env' });
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function testLogin() {
  console.log("Testing login with darshangolechha8@gmail.com...");
  
  // Note: we don't know the password, but we can test just fetching the profile if we have the ID.
  // The user ID was 5d604036-737f-4766-979d-c108825d0ebc
  const userId = '5d604036-737f-4766-979d-c108825d0ebc';
  
  console.log(`Attempting to fetch profile for ID ${userId} anonymously...`);
  
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();
    
  console.log("Result:", { data, error });
}

testLogin();
