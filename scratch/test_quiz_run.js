const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

async function testQuiz() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL.trim();
  const supabaseKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY).trim();
  const supabase = createClient(supabaseUrl, supabaseKey);

  console.log("Testing product search with various filters...");

  // Test 1: Fetch all products
  const { data: allProds, count } = await supabase.from('products').select('*', { count: 'exact' });
  console.log(`Total products in DB: ${count}`);
  allProds.slice(0, 5).forEach(p => {
    console.log(`- ${p.title} | ₹${p.price} | Category: ${p.category} | Tags: ${JSON.stringify(p.occasion_tags)}`);
  });

  // Test 2: Simulating Quiz filters
  const { data: catProds } = await supabase.from('products').select('*').eq('category', 'Hampers & Gift Boxes');
  console.log(`Hampers & Gift Boxes count: ${catProds ? catProds.length : 0}`);
}

testQuiz();
