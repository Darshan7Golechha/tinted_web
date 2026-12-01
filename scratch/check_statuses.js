const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

async function checkDatabaseStatuses() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL.trim();
  const supabaseKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY).trim();
  const supabase = createClient(supabaseUrl, supabaseKey);

  console.log("--- Checking Order Statuses ---");
  const { data: orderStatuses, error: err1 } = await supabase.from('orders').select('status');
  if (err1) {
    console.error("Order fetch error:", err1.message);
  } else {
    const counts = {};
    (orderStatuses || []).forEach(o => {
      counts[o.status] = (counts[o.status] || 0) + 1;
    });
    console.log("Orders status distribution:", counts);
  }

  console.log("\n--- Checking Profile Roles ---");
  const { data: profileRoles, error: err2 } = await supabase.from('profiles').select('role');
  if (err2) {
    console.error("Profiles fetch error:", err2.message);
  } else {
    const counts = {};
    (profileRoles || []).forEach(p => {
      counts[p.role] = (counts[p.role] || 0) + 1;
    });
    console.log("Profiles role distribution:", counts);
  }

  console.log("\n--- Checking Custom Order Requests Statuses ---");
  const { data: reqStatuses, error: err3 } = await supabase.from('custom_order_requests').select('status');
  if (err3) {
    console.error("Custom requests fetch error:", err3.message);
  } else {
    const counts = {};
    (reqStatuses || []).forEach(r => {
      counts[r.status] = (counts[r.status] || 0) + 1;
    });
    console.log("Custom requests status distribution:", counts);
  }
}

checkDatabaseStatuses();
