const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

async function run() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL.trim();
  const supabaseKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY).trim();
  const supabase = createClient(supabaseUrl, supabaseKey);

  const { data: sellers, error: sErr } = await supabase.from('seller_profiles').select('id, store_name, city, state, store_slug');
  console.log("=== SELLER PROFILES ===");
  console.table(sellers);

  for (const s of sellers) {
    const { count: prodCount } = await supabase.from('products').select('*', { count: 'exact', head: true }).eq('seller_id', s.id);
    console.log(`Store: ${s.store_name} (${s.store_slug}) in ${s.city}, ${s.state} -> Products: ${prodCount}`);
  }

  const { count: totalProducts } = await supabase.from('products').select('*', { count: 'exact', head: true });
  const { count: totalImages } = await supabase.from('product_images').select('*', { count: 'exact', head: true });
  const { count: totalVariants } = await supabase.from('product_variants').select('*', { count: 'exact', head: true });
  const { count: videoProducts } = await supabase.from('products').select('*', { count: 'exact', head: true }).not('video_url', 'is', null);

  console.log("\n=== DATABASE TOTALS ===");
  console.log(`Total Products: ${totalProducts}`);
  console.log(`Total Gallery Images: ${totalImages}`);
  console.log(`Total Product Variants: ${totalVariants}`);
  console.log(`Products with Video Showcase: ${videoProducts}`);
}

run();
