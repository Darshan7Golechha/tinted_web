const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

async function findProducts() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL.trim();
  const supabaseKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY).trim();
  const supabase = createClient(supabaseUrl, supabaseKey);

  console.log("Searching for product traces in database tables...");

  // 1. Check orders / order_items
  const { data: orderItems, error: oiErr } = await supabase.from('order_items').select('*');
  console.log("Order items:", oiErr ? oiErr.message : orderItems);

  // 2. Check orders metadata / line items
  const { data: orders, error: oErr } = await supabase.from('orders').select('*');
  console.log("Orders:", oErr ? oErr.message : orders);

  // 3. Check cart_items
  const { data: cartItems, error: cErr } = await supabase.from('cart_items').select('*');
  console.log("Cart items:", cErr ? cErr.message : cartItems);

  // 4. Check reviews
  const { data: reviews, error: rErr } = await supabase.from('reviews').select('*');
  console.log("Reviews:", rErr ? rErr.message : reviews);

  // 5. Check audit logs / admin logs
  const { data: auditLogs, error: aErr } = await supabase.from('admin_audit_log').select('*');
  console.log("Audit logs:", aErr ? aErr.message : auditLogs);

  // 6. Check seller_catalogs
  const { data: catalogs, error: catErr } = await supabase.from('seller_catalogs').select('*');
  console.log("Seller Catalogs:", catErr ? catErr.message : catalogs);
}

findProducts();
