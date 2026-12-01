const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

async function inspectChats() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL.trim();
  const supabaseKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY).trim();
  const supabase = createClient(supabaseUrl, supabaseKey);

  const { data: chats, error } = await supabase.from('chats').select('*');
  if (error) {
    console.error("Error fetching chats:", error);
    return;
  }

  console.log(`Total chats in DB: ${chats ? chats.length : 0}`);
  (chats || []).forEach(c => {
    console.log(`Chat ID: ${c.id} | chat_type: ${c.chat_type} | context_id: ${c.context_id} | product_id: ${c.product_id} | custom_request_id: ${c.custom_request_id}`);
  });
}

inspectChats();
