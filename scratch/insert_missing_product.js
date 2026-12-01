const path = require('path');
const fs = require('fs');
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL.trim();
const supabaseKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY).trim();
const supabase = createClient(supabaseUrl, supabaseKey);

const SELLER_DG = '90cd6eb7-7f47-41c5-af44-5a6558d3e6eb'; // dg@gmail.com

async function insertMissingProduct() {
  const filename = "images (21).jpeg";
  const srcPath = "/Users/mac/Desktop/gifts photos/" + filename;
  const targetFilename = "user_gift_22.jpeg";
  const destPath = path.join(__dirname, '../public/uploads/products', targetFilename);

  fs.copyFileSync(srcPath, destPath);
  const publicUrl = `/uploads/products/${targetFilename}`;

  const spec = {
    seller: SELLER_DG,
    title: "Executive Wooden Desk Organiser & Clock",
    category: "Corporate Gifting",
    is_corporate: true,
    corporate_category: "Client Gifts",
    price: 2799.00,
    discounted_price: 2399.00,
    moq: 1,
    accepts_branding: true,
    gift_wrap_available: true,
    gift_wrap_price: 79.00,
    occasion_tags: ["Corporate Gifting", "Personalized Gifts"],
    delivery_estimate: "4-6 business days",
    description: `Solid Sheesham wood executive desk valet with analog clock, smartphone charging stand, and multi-compartment pen holder. Hand-polished with natural wax.`
  };

  const { data: newProd, error: prodErr } = await supabase
    .from('products')
    .insert({
      seller_id: spec.seller,
      title: spec.title,
      description: spec.description,
      price: spec.price,
      discounted_price: spec.discounted_price,
      product_type: 'direct',
      category: spec.category,
      occasion_tags: spec.occasion_tags,
      thumbnail_url: publicUrl,
      delivery_estimate: spec.delivery_estimate,
      shipping_cost: 0,
      moq: spec.moq,
      gift_wrap_available: spec.gift_wrap_available,
      gift_wrap_price: spec.gift_wrap_price,
      accepts_branding: spec.accepts_branding,
      is_corporate: spec.is_corporate,
      corporate_category: spec.corporate_category,
      is_published: true,
      is_archived: false
    })
    .select()
    .single();

  if (prodErr || !newProd) {
    console.error("Error inserting missing product:", prodErr?.message);
    return;
  }

  await supabase.from('product_images').insert({
    product_id: newProd.id,
    image_url: publicUrl,
    sort_order: 0
  });

  console.log(`✓ Inserted product 37/37: "${spec.title}"`);
}

insertMissingProduct();
