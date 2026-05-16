require('dotenv').config({ path: '.env' });
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function syncProfiles() {
  console.log("Fetching users from auth.users...");
  const { data: { users }, error: usersError } = await supabase.auth.admin.listUsers();
  
  if (usersError) {
    console.error("Error fetching users:", usersError);
    return;
  }
  
  console.log(`Found ${users.length} users in auth.users.`);
  
  for (const user of users) {
    console.log(`Checking profile for user ${user.id} (${user.email})...`);
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('id')
      .eq('id', user.id)
      .single();
      
    if (profileError && profileError.code === 'PGRST116') {
        // Profile not found, let's create it
        console.log(`Profile NOT found for ${user.email}. Creating...`);
        const defaultRole = user.user_metadata?.role || 'buyer';
        const fullName = user.user_metadata?.full_name || user.email.split('@')[0];
        
        const { error: insertError } = await supabase
          .from('profiles')
          .insert({
            id: user.id,
            email: user.email,
            full_name: fullName,
            role: defaultRole
          });
          
        if (insertError) {
          console.error(`Error creating profile for ${user.email}:`, insertError);
        } else {
          console.log(`Successfully created profile for ${user.email}.`);
        }
    } else if (profileError) {
        console.error(`Error checking profile for ${user.email}:`, profileError);
    } else {
        console.log(`Profile already exists for ${user.email}.`);
    }
  }
  
  console.log("Sync complete.");
}

syncProfiles();
