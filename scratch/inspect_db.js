const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

async function inspectDb() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL.trim();
  // Try to use service role key if available, otherwise fallback to anon key
  const supabaseKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY).trim();

  const supabase = createClient(supabaseUrl, supabaseKey);
  console.log("Connecting to Supabase...");

  // 1. Fetch profiles
  const { data: profiles, error: pError } = await supabase.from('profiles').select('id, email, role');
  if (pError) {
    console.error("Error fetching profiles:", pError.message);
  } else {
    console.log("\n=== PROFILES IN DB ===");
    profiles.forEach(p => {
      console.log(`ID: ${p.id} | Email: ${p.email} | Role: ${p.role}`);
    });
  }

  // 2. Fetch products grouped by seller_id
  const { data: products, error: prodError } = await supabase.from('products').select('id, seller_id, title');
  if (prodError) {
    console.error("Error fetching products:", prodError.message);
  } else {
    console.log("\n=== PRODUCTS IN DB ===");
    const counts = {};
    products.forEach(p => {
      counts[p.seller_id] = (counts[p.seller_id] || 0) + 1;
    });
    Object.keys(counts).forEach(sellerId => {
      console.log(`Seller ID: ${sellerId} has ${counts[sellerId]} products`);
    });
  }

  // 3. Fetch orders
  const { data: orders, error: oError } = await supabase.from('orders').select('id, seller_id, buyer_id, status');
  if (oError) {
    console.error("Error fetching orders:", oError.message);
  } else {
    console.log("\n=== ORDERS IN DB ===");
    orders.forEach(o => {
      console.log(`Order ID: ${o.id} | Seller ID: ${o.seller_id} | Buyer ID: ${o.buyer_id} | Status: ${o.status}`);
    });
  }
}

inspectDb();
