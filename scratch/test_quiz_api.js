const { RunGiftQuiz } = require('../src/application/gift-quiz/use-cases/RunGiftQuiz');
const { SupabaseProductRepository } = require('../src/infrastructure/products/supabase-product-repository');
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

async function testQuizFlow() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL.trim();
  const supabaseKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY).trim();
  const supabase = createClient(supabaseUrl, supabaseKey);

  const repository = new SupabaseProductRepository(supabase);
  const useCase = new RunGiftQuiz(repository);

  console.log("Testing quiz execution for various quiz options...");

  const quizCases = [
    { recipient: "Partner", occasion: "Birthday", budget: "₹2000–₹5000", preference: "Personalized & Custom" },
    { recipient: "Colleague", occasion: "Corporate", budget: "₹500–₹2000", preference: "Executive Gifting" },
    { recipient: "Family", occasion: "Housewarming", budget: "Under ₹500", preference: "Home Decor & Living" },
    { recipient: "Friend", occasion: "Festive / Diwali", budget: "Above ₹5000", preference: "Surprise Me" }
  ];

  for (const c of quizCases) {
    const res = await useCase.execute(c);
    console.log(`\nQuiz Inputs: ${JSON.stringify(c)}`);
    console.log(`Explanation: ${res.explanation}`);
    console.log(`Found Products Count: ${res.products.length}`);
    if (res.products.length > 0) {
      console.log(`Top 2 Products:`, res.products.slice(0, 2).map(p => `${p.title} (₹${p.price})`));
    }
  }
}

testQuizFlow();
