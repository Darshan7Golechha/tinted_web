const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

async function run() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL.trim();
  const supabaseKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY).trim();
  const supabase = createClient(supabaseUrl, supabaseKey);

  console.log("🧹 Cleaning up products added during test seeding...");

  // 1. Fetch count before deletion
  const { count: countBefore } = await supabase.from('products').select('*', { count: 'exact', head: true });
  console.log(`Total products before cleanup: ${countBefore}`);

  // 2. Delete all products (CASCADE will delete product_images and product_variants)
  const { error: delError } = await supabase.from('products').delete().neq('id', '00000000-0000-0000-0000-000000000000');

  if (delError) {
    console.error("Error deleting products:", delError.message);
  } else {
    console.log("✓ Successfully deleted products.");
  }

  // 3. Verify count after deletion
  const { count: countAfter } = await supabase.from('products').select('*', { count: 'exact', head: true });
  const { count: imgAfter } = await supabase.from('product_images').select('*', { count: 'exact', head: true });
  const { count: varAfter } = await supabase.from('product_variants').select('*', { count: 'exact', head: true });

  console.log("\n=== POST-CLEANUP DATABASE STATUS ===");
  console.log(`Remaining Products: ${countAfter}`);
  console.log(`Remaining Product Images: ${imgAfter}`);
  console.log(`Remaining Product Variants: ${varAfter}`);
}

run();
