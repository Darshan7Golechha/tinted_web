const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const SOURCE_DIR = '/Users/mac/Desktop/gifts photos';
const PUBLIC_UPLOADS_DIR = path.join(__dirname, '../public/uploads/products');

// Create public directory if it doesn't exist
if (!fs.existsSync(PUBLIC_UPLOADS_DIR)) {
  fs.mkdirSync(PUBLIC_UPLOADS_DIR, { recursive: true });
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL.trim();
const supabaseKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY).trim();
const supabase = createClient(supabaseUrl, supabaseKey);

// Seller IDs
const SELLER_DARSHAN = 'ea44e31f-df4a-43eb-bf04-7af8a229797f'; // darshangolechha0308@gmail.com (Artisan Hub)
const SELLER_DG = '90cd6eb7-7f47-41c5-af44-5a6558d3e6eb';      // dg@gmail.com (Earthy Elegance)

async function main() {
  console.log("🚀 Starting processing of user photos from /Users/mac/Desktop/gifts photos...");

  // 1. Ensure seller profiles exist and have proper titles/slugs
  await supabase.from('seller_profiles').upsert([
    {
      id: SELLER_DARSHAN,
      store_name: 'Artisan Hub & Hampers',
      store_slug: 'artisan-hub-hampers',
      city: 'Mumbai',
      state: 'Maharashtra',
      specialization_tags: ['Luxury Hampers', 'Corporate Gifting', 'Personalized Gifts'],
      is_verified: true,
      is_bulk_ready: true,
      kyc_status: 'approved'
    },
    {
      id: SELLER_DG,
      store_name: 'Earthy Elegance Gifts',
      store_slug: 'earthy-elegance-gifts',
      city: 'Jaipur',
      state: 'Rajasthan',
      specialization_tags: ['Artisanal Crafts', 'Custom Gift Sets', 'Executive Gifting'],
      is_verified: true,
      is_bulk_ready: true,
      kyc_status: 'approved'
    }
  ], { onConflict: 'id' });

  // 2. Read all photo files
  const files = fs.readdirSync(SOURCE_DIR).filter(f => f.endsWith('.jpeg') || f.endsWith('.jpg') || f.endsWith('.png'));
  console.log(`Found ${files.length} photo files.`);

  // Mapping of filenames to rich product specifications
  const PRODUCT_SPECS = [
    {
      filename: "images.jpeg",
      seller: SELLER_DG,
      title: "The Midnight Executive Luxe Corporate Gift Box",
      category: "Corporate Gifting",
      is_corporate: true,
      corporate_category: "Client Gifts",
      price: 3899.00,
      discounted_price: 3499.00,
      moq: 1,
      accepts_branding: true,
      gift_wrap_available: true,
      gift_wrap_price: 99.00,
      personalisation_instructions: "Specify company logo or recipient initials for leather wallet & metal pen engraving.",
      occasion_tags: ["Corporate Gifting", "Birthday Gifts", "Luxury / Premium"],
      delivery_estimate: "3-5 business days across India",
      description: `Elevate your professional corporate relationships with 'The Midnight Executive Luxe Gift Box'. Curated exclusively for VIP clients, board members, and executive onboarding, this sleek gift set combines premium functionality with understated elegance.

Included in this Artisan Box:
• Genuine Full-Grain Leather Bi-Fold Wallet with RFID protection
• Matte Black Double-Walled Vacuum Insulated Tumbler Flask (500ml, keeps beverages hot for 12h / cold for 24h)
• Classic Stainless Steel Quartz Wristwatch with genuine brown leather strap
• Soft Plush Navy Microfiber Fleece Travel Roll Blanket
• Heavyweight Matte Ceramic Coffee Mug (350ml)
• Matte Black Executive Rollerball Pen & Metal Key Ring Set
• Premium Rigid Gold-Ribboned Gift Presentation Crate

Every component is crafted to perfection and can be customized with laser-engraved corporate logos or recipient monograms for bulk orders.`
    },
    {
      filename: "images (1).jpeg",
      seller: SELLER_DARSHAN,
      title: "You Are My Sunshine Gourmet & Music Pamper Box",
      category: "Hampers & Gift Boxes",
      is_corporate: false,
      price: 2499.00,
      discounted_price: 2199.00,
      moq: 1,
      accepts_branding: false,
      gift_wrap_available: true,
      gift_wrap_price: 79.00,
      personalisation_instructions: "Please enter the name or custom text to print on the ceramic mug (max 20 characters).",
      occasion_tags: ["Birthday Gifts", "Anniversary Gifts", "Personalized Gifts", "Hampers & Gift Boxes"],
      delivery_estimate: "3-5 business days",
      description: `Spread instant joy and warmth with the 'You Are My Sunshine' Artisan Pamper Crate. Hand-assembled with love, this delicate gift box is designed to brighten up anyone's day with sweet treats, relaxing aromas, and nostalgic music.

What's Inside:
• Hand-Carved Sheesham Wood Vintage Wind-Up Music Box (plays 'You Are My Sunshine')
• Custom Printed Artisanal Ceramic Mug ('Personalize Me' custom gold lettering available)
• Tin Container of Hand-Baked Gourmet Chocolate Chip 'Cookie O' Clock' Cookies (150g)
• Hand-Poured Botanical Soy Wax Scented Candle in Frost Glass
• Handcrafted Heart-Shaped Pistachio & White Chocolate Pralines
• Preserved White Gardenia Bloom Accents & Keepsake Greeting Card

Perfect for birthdays, anniversaries, or sending a heartwarming virtual hug to someone special.`
    },
    {
      filename: "images (2).jpeg",
      seller: SELLER_DARSHAN,
      title: "Fruitilicious Exotic Floral & Fruit Tower Crate",
      category: "Hampers & Gift Boxes",
      is_corporate: true,
      corporate_category: "Client Gifts",
      price: 4599.00,
      discounted_price: 3999.00,
      moq: 1,
      accepts_branding: false,
      gift_wrap_available: true,
      gift_wrap_price: 149.00,
      occasion_tags: ["Hampers & Gift Boxes", "Festive / Rakhi", "Wedding & Bridal", "Luxury / Premium"],
      delivery_estimate: "1-2 business days (Express Local Delivery)",
      description: `A showstopping celebration hamper! The 'Fruitilicious Exotic Floral & Fruit Tower' is a breathtaking arrangement of farm-fresh imported fruits harmoniously blended with fragrant fresh roses and botanical foliage inside a crystal-clear display box.

Hamper Highlights:
• Hand-Selected Premium Fruit Basket: Washington Red Apples, Crisp Green Apples, Royal Red Grapes, Fresh Passion Fruit, Tropical Kiwis, Juicy Lemons, and Sweet Oranges
• Fresh Floral Arrangement: Fresh Amber Garden Roses, Baby's Breath, and Eucalyptus Sprigs
• High-Clarity Acrylic Display Case tied with Satin Pink Ribbon and 'Fruitilicious' Monogram Tag
• Handcrafted Wellness Greeting Card

An ideal healthy luxury gift for housewarmings, festive celebrations, Diwali, or high-end corporate greetings.`
    },
    {
      filename: "images (3).jpeg",
      seller: SELLER_DG,
      title: "Artisanal Scented Soy Candle & Bath Salt Spa Set",
      category: "Candles & Fragrance",
      is_corporate: false,
      price: 1699.00,
      discounted_price: 1399.00,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 49.00,
      occasion_tags: ["Candles & Fragrance", "Birthday Gifts", "Eco-Friendly"],
      delivery_estimate: "2-4 business days",
      description: `Transform any room into a tranquil sanctuary with our Artisanal Scented Soy Candle & Epsom Bath Salt Spa Gift Set. Hand-poured using 100% natural eco-friendly soy wax and essential oil blends.

Set Includes:
• 250g Hand-Poured Lavender & Chamomile Soy Candle in Frosted Amber Glass
• 200g Himalayan Pink Salt & Dead Sea Mineral Bath Soak infused with Rose Petals
• Natural Loofah Body Scrubber & Wooden Spoon
• Hand-Woven Cotton Face Towel

Free of paraffin, synthetic dyes, and parabens. Burn time: 45+ hours.`
    },
    {
      filename: "images (4).jpeg",
      seller: SELLER_DARSHAN,
      title: "Heritage Brass Puja Thali & Diya Gift Set",
      category: "Home Decor",
      is_corporate: true,
      corporate_category: "Promotional Products",
      price: 2199.00,
      discounted_price: 1899.00,
      moq: 1,
      accepts_branding: true,
      gift_wrap_available: true,
      gift_wrap_price: 59.00,
      occasion_tags: ["Festive / Rakhi", "Housewarming", "Corporate Gifting"],
      delivery_estimate: "3-5 business days",
      description: `Celebrate Indian traditions with our handcrafted Heritage Pure Brass Puja Thali Gift Set. Hand-engraved by brassware artisans of Moradabad, this traditional set radiates divine grace and elegance.

Included in the Box:
• 10-inch Heavy Gauge Engraved Pure Brass Thali Plate
• Handcrafted Brass Oil Diya Lamp with intricate lattice work
• Pair of Brass Bowls for Kumkum and Chawal
• Hand-carved Brass Bell & Agarbatti Holder
• Velvet Lined Red Presentation Box

Ideal for Diwali gifting, housewarmings, wedding favors, and corporate festive rewards.`
    },
    {
      filename: "images (5).jpeg",
      seller: SELLER_DG,
      title: "Royal Velvet Dry Fruit & Nut Festive Box",
      category: "Hampers & Gift Boxes",
      is_corporate: true,
      corporate_category: "Employee Gifts",
      price: 1899.00,
      discounted_price: 1599.00,
      moq: 5,
      accepts_branding: true,
      gift_wrap_available: true,
      gift_wrap_price: 49.00,
      occasion_tags: ["Festive / Rakhi", "Corporate Gifting", "Hampers & Gift Boxes"],
      delivery_estimate: "3-5 business days",
      description: `A traditional favor reimagined in opulent style! The Royal Velvet Festive Hamper features four partitioned compartments filled with vacuum-sealed premium dry fruits.

Dry Fruit Selection (100g each):
• Jumbo Roasted & Salted California Almonds
• Whole Organic Kashmiri Walnuts
• Premium Roasted Cashew Nuts
• Afghan Sun-Dried Raisins

Enclosed in a handcrafted royal navy velvet rigid box embellished with antique gold foil motifs.`
    },
    {
      filename: "images (6).jpeg",
      seller: SELLER_DARSHAN,
      title: "Botanical Rose & Gold Honey Pamper Gift Crate",
      category: "Hampers & Gift Boxes",
      is_corporate: false,
      price: 2899.00,
      discounted_price: 2499.00,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 69.00,
      occasion_tags: ["Birthday Gifts", "Anniversary Gifts", "Eco-Friendly"],
      delivery_estimate: "3-5 business days",
      description: `Indulge in sweet luxury with our Botanical Rose & Wildflower Honey Crate. Combining organic pantry delights with artisanal home wellness products.

Included Items:
• 250g Organic Raw Wildflower Honey Jar with Wooden Honey Dipper Stick
• Handcrafted Rosewater & Coconut Milk Soap Bar
• Soy Wax Scented Pillar Candle infused with Dried Pink Rose Buds
• Hand-Blown Glass Tea Infuser Cup with Bamboo Lid
• Selection of Organic Chamomile Herbal Tea Pyramid Bags (10 count)`
    },
    {
      filename: "images (7).jpeg",
      seller: SELLER_DG,
      title: "Monogrammed Genuine Leather Travel Desk Set",
      category: "Personalized Gifts",
      is_corporate: true,
      corporate_category: "Employee Welcome Kits",
      price: 3299.00,
      discounted_price: 2799.00,
      moq: 1,
      accepts_branding: true,
      personalisation_instructions: "Specify up to 3 letters to blind-emboss or gold-foil on the leather organizer.",
      gift_wrap_available: true,
      gift_wrap_price: 79.00,
      occasion_tags: ["Personalized Gifts", "Corporate Gifting", "Under ₹500"],
      delivery_estimate: "4-6 business days",
      description: `Sophistication meets utility! The Monogrammed Genuine Leather Travel Desk Set is crafted from top-grain tan leather that ages gracefully over time.

Features:
• Leather Desk Mat & Mousepad Tray
• Passport & Travel Document Wallet with Credit Card Slots
• Monogrammed Leather Keyring & Cable Organizer Snap
• Brass Mechanical Twist Pen in Leather Sleeve

Hand-stitched with heavy-duty waxed thread for lifetime durability.`
    },
    {
      filename: "images (8).jpeg",
      seller: SELLER_DARSHAN,
      title: "Hand-Painted Terracotta Plant Pot Trio",
      category: "Ceramics & Pottery",
      is_corporate: false,
      price: 1299.00,
      discounted_price: 999.00,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 39.00,
      occasion_tags: ["Ceramics & Pottery", "Eco-Friendly", "Housewarming"],
      delivery_estimate: "3-5 business days",
      description: `Bring fresh vibrant colors into your living space with this set of 3 Hand-Painted Terracotta Indoor Planter Pots. Hand-thrown by master potters using natural clay and painted with weather-resistant bohemian acrylic patterns.

Dimensions & Details:
• Small: 4\" Diameter x 4\" Height
• Medium: 5.5\" Diameter x 5.5\" Height
• Large: 7\" Diameter x 6.5\" Height
• Integrated bottom drainage holes with terracotta saucers included.`
    },
    {
      filename: "images (9).jpeg",
      seller: SELLER_DG,
      title: "Artisan Wood & Resin Floating Wall Shelf",
      category: "Home Decor",
      is_corporate: false,
      price: 2699.00,
      discounted_price: 2299.00,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 89.00,
      occasion_tags: ["Home Decor", "Housewarming", "Luxury / Premium"],
      delivery_estimate: "4-6 business days",
      description: `A stunning piece of functional wall art! Our Artisan Wood & Resin Floating Shelf blends natural live-edge teak wood slabs with deep ocean-blue translucent epoxy resin.

Specifications:
• Size: 24\" Length x 7\" Depth x 1.5\" Thickness
• Sealed with food-safe natural hard-wax oil
• Heavy-duty concealed steel mounting brackets included (supports up to 15kg)`
    },
    {
      filename: "images (10).jpeg",
      seller: SELLER_DARSHAN,
      title: "Handwoven Kashmiri Pashmina Silk Scarf",
      category: "Textiles & Fabric",
      is_corporate: false,
      price: 3999.00,
      discounted_price: 3499.00,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 99.00,
      occasion_tags: ["Textiles & Fabric", "Luxury / Premium", "Anniversary Gifts"],
      delivery_estimate: "3-5 business days",
      description: `Woven on traditional handlooms in Srinagar, this Featherlight Kashmiri Pashmina Silk Scarf features delicate needlework and a soft, feather-soft texture that drapes fluidly.`
    },
    {
      filename: "images (11).jpeg",
      seller: SELLER_DG,
      title: "Handcrafted Copper Water Bottle & Tumbler Set",
      category: "Eco-Friendly",
      is_corporate: true,
      corporate_category: "Drinkware",
      price: 1599.00,
      discounted_price: 1299.00,
      moq: 1,
      accepts_branding: true,
      gift_wrap_available: true,
      gift_wrap_price: 49.00,
      occasion_tags: ["Eco-Friendly", "Corporate Gifting", "Housewarming"],
      delivery_estimate: "3-5 business days",
      description: `Promote ayurvedic health and wellness with our 100% Pure Hammered Copper Water Bottle (900ml) paired with 2 matching copper tumblers (300ml).`
    },
    {
      filename: "images (12).jpeg",
      seller: SELLER_DARSHAN,
      title: "Custom Photo Engraved Wooden Lamp Stand",
      category: "Personalized Gifts",
      is_corporate: false,
      price: 1499.00,
      discounted_price: 1199.00,
      moq: 1,
      personalisation_instructions: "Upload your high-res photo or message for laser engraving on the wooden base.",
      gift_wrap_available: true,
      gift_wrap_price: 49.00,
      occasion_tags: ["Personalized Gifts", "Birthday Gifts", "Anniversary Gifts"],
      delivery_estimate: "4-6 business days",
      description: `Illuminate cherished memories! This custom warm-white LED acrylic optical illusion night lamp features precision laser engraving on a solid beechwood base.`
    },
    {
      filename: "images (13).jpeg",
      seller: SELLER_DG,
      title: "Artisanal Ceramic Teacup & Saucer Quad Set",
      category: "Ceramics & Pottery",
      is_corporate: false,
      price: 1999.00,
      discounted_price: 1699.00,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 59.00,
      occasion_tags: ["Ceramics & Pottery", "Housewarming"],
      delivery_estimate: "3-5 business days",
      description: `Set of 4 hand-thrown ceramic tea cups with matching oval saucers finished in an organic speckled cream glaze.`
    },
    {
      filename: "images (14).jpeg",
      seller: SELLER_DARSHAN,
      title: "Luxury Handmade Soap & Bath Bomb Gift Box",
      category: "Hampers & Gift Boxes",
      is_corporate: false,
      price: 1399.00,
      discounted_price: 1099.00,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 39.00,
      occasion_tags: ["Birthday Gifts", "Eco-Friendly"],
      delivery_estimate: "2-4 business days",
      description: `Pamper yourself with 4 cold-pressed organic soap bars (Rose, Honey-Oat, Tea Tree, Lavender) and 2 fizzy aromatherapy bath bombs.`
    },
    {
      filename: "images (15).jpeg",
      seller: SELLER_DG,
      title: "Hand-Carved Marble Inlay Coasters (Set of 4)",
      category: "Home Decor",
      is_corporate: true,
      corporate_category: "Other",
      price: 1799.00,
      discounted_price: 1499.00,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 49.00,
      occasion_tags: ["Home Decor", "Housewarming", "Corporate Gifting"],
      delivery_estimate: "3-5 business days",
      description: `White Makrana marble coasters decorated with semi-precious lapis lazuli and brass inlay work inspired by Taj Mahal artisans.`
    },
    {
      filename: "images (16).jpeg",
      seller: SELLER_DARSHAN,
      title: "Vintage Hand-Stitched Leather Journal",
      category: "Stationery & Paper",
      is_corporate: false,
      price: 1199.00,
      discounted_price: 899.00,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 39.00,
      occasion_tags: ["Stationery & Paper", "Birthday Gifts"],
      delivery_estimate: "3-5 business days",
      description: `Handcrafted notebook with 200 pages of recycled cotton deckle-edge parchment paper encased in distressed dark brown leather.`
    },
    {
      filename: "images (17).jpeg",
      seller: SELLER_DG,
      title: "Handcrafted Silver Filigree Pendant Necklace",
      category: "Handmade Jewelry",
      is_corporate: false,
      price: 2299.00,
      discounted_price: 1899.00,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 69.00,
      occasion_tags: ["Handmade Jewelry", "Anniversary Gifts", "Wedding & Bridal"],
      delivery_estimate: "3-5 business days",
      description: `925 Sterling Silver filigree floral motif pendant chain handcrafted by master silversmiths.`
    },
    {
      filename: "images (18).jpeg",
      seller: SELLER_DARSHAN,
      title: "Gourmet Artisan Chocolate & Coffee Crate",
      category: "Hampers & Gift Boxes",
      is_corporate: true,
      corporate_category: "Employee Gifts",
      price: 2399.00,
      discounted_price: 1999.00,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 69.00,
      occasion_tags: ["Hampers & Gift Boxes", "Festive / Rakhi", "Corporate Gifting"],
      delivery_estimate: "3-5 business days",
      description: `Includes 250g South Indian Filter Coffee grounds, French Press, 4 single-origin bean-to-bar dark chocolate bars, and stainless steel stirrer.`
    },
    {
      filename: "images (19).jpeg",
      seller: SELLER_DG,
      title: "Artisanal Brass Hand Bell & Incense Burner",
      category: "Home Decor",
      is_corporate: false,
      price: 899.00,
      discounted_price: 699.00,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 29.00,
      occasion_tags: ["Home Decor", "Under ₹500"],
      delivery_estimate: "2-4 business days",
      description: `Pure solid brass chiming bell paired with lotus-shaped incense cone holder.`
    },
    {
      filename: "images (20).jpeg",
      seller: SELLER_DARSHAN,
      title: "Eco-Friendly Jute & Canvas Shopping Tote Set",
      category: "Eco-Friendly",
      is_corporate: true,
      corporate_category: "Promotional Products",
      price: 799.00,
      discounted_price: 599.00,
      moq: 10,
      accepts_branding: true,
      gift_wrap_available: true,
      gift_wrap_price: 29.00,
      occasion_tags: ["Eco-Friendly", "Corporate Gifting", "Under ₹500"],
      delivery_estimate: "3-5 business days",
      description: `Heavy-duty laminated natural jute shopping tote bags with padded cotton webbed handles.`
    },
    {
      filename: "images (21).jpeg",
      seller: SELLER_DG,
      title: "Executive Wooden Desk Organiser & Clock",
      category: "Corporate Gifting",
      is_corporate: true,
      corporate_category: "Executive Desk Accessories",
      price: 2799.00,
      discounted_price: 2399.00,
      moq: 1,
      accepts_branding: true,
      gift_wrap_available: true,
      gift_wrap_price: 79.00,
      occasion_tags: ["Corporate Gifting", "Personalized Gifts"],
      delivery_estimate: "4-6 business days",
      description: `Solid Sheesham wood desk valet with analog clock, wireless smartphone charging pad, and pen holder.`
    },
    {
      filename: "images (22).jpeg",
      seller: SELLER_DARSHAN,
      title: "Hand-Painted Wooden Spice Chest Box",
      category: "Home Decor",
      is_corporate: false,
      price: 1899.00,
      discounted_price: 1599.00,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 49.00,
      occasion_tags: ["Home Decor", "Housewarming"],
      delivery_estimate: "3-5 business days",
      description: `Miniature wooden chest of 6 drawers hand-painted in traditional Jodhpur folk art style.`
    },
    {
      filename: "images (23).jpeg",
      seller: SELLER_DG,
      title: "Luxurious Silk Velvet Cushion Cover Pair",
      category: "Textiles & Fabric",
      is_corporate: false,
      price: 1499.00,
      discounted_price: 1199.00,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 39.00,
      occasion_tags: ["Textiles & Fabric", "Housewarming"],
      delivery_estimate: "3-5 business days",
      description: `Pair of 16x16 inch quilted velvet cushion covers featuring gold corded piping edges.`
    },
    {
      filename: "images (24).jpeg",
      seller: SELLER_DARSHAN,
      title: "Handcrafted Ceramic Essential Oil Burner",
      category: "Candles & Fragrance",
      is_corporate: false,
      price: 599.00,
      discounted_price: 449.00,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 29.00,
      occasion_tags: ["Candles & Fragrance", "Under ₹500"],
      delivery_estimate: "2-4 business days",
      description: `Hand-cut stoneware aroma diffuser burner complete with 2 tealight candles and 10ml Lemongrass essential oil.`
    },
    {
      filename: "images (25).jpeg",
      seller: SELLER_DG,
      title: "Handwoven Bamboo & Cane Fruit Basket",
      category: "Eco-Friendly",
      is_corporate: false,
      price: 899.00,
      discounted_price: 699.00,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 39.00,
      occasion_tags: ["Eco-Friendly", "Housewarming"],
      delivery_estimate: "3-5 business days",
      description: `Sturdy handmade cane fruit bowl woven by North-East tribal artisans.`
    },
    {
      filename: "images (26).jpeg",
      seller: SELLER_DARSHAN,
      title: "Customized Wooden Key Holder Stand",
      category: "Personalized Gifts",
      is_corporate: false,
      price: 799.00,
      discounted_price: 599.00,
      moq: 1,
      personalisation_instructions: "Specify family name or house name for laser cutting.",
      gift_wrap_available: true,
      gift_wrap_price: 29.00,
      occasion_tags: ["Personalized Gifts", "Under ₹500", "Housewarming"],
      delivery_estimate: "3-5 business days",
      description: `Wall-mounted wooden key rack with 5 antique metal hooks customized with your family surname.`
    },
    {
      filename: "images (27).jpeg",
      seller: SELLER_DG,
      title: "Artisanal Resin & Dried Flower Coasters Set",
      category: "Home Decor",
      is_corporate: false,
      price: 1199.00,
      discounted_price: 949.00,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 39.00,
      occasion_tags: ["Home Decor", "Birthday Gifts"],
      delivery_estimate: "3-5 business days",
      description: `Clear hexagon resin coasters encapsulating real pressed yellow statice flowers and gold leaf flakes.`
    },
    {
      filename: "images (28).jpeg",
      seller: SELLER_DARSHAN,
      title: "Traditional Brass Diya Stand for Home Puja",
      category: "Home Decor",
      is_corporate: false,
      price: 1299.00,
      discounted_price: 999.00,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 49.00,
      occasion_tags: ["Festive / Rakhi", "Housewarming"],
      delivery_estimate: "3-5 business days",
      description: `3-tier solid brass peacock oil lamp stand for festive lighting.`
    },
    {
      filename: "images (29).jpeg",
      seller: SELLER_DG,
      title: "Handmade Marbled Paper File Folder Set",
      category: "Stationery & Paper",
      is_corporate: true,
      corporate_category: "Promotional Products",
      price: 699.00,
      discounted_price: 549.00,
      moq: 5,
      gift_wrap_available: true,
      gift_wrap_price: 29.00,
      occasion_tags: ["Stationery & Paper", "Corporate Gifting", "Under ₹500"],
      delivery_estimate: "3-5 business days",
      description: `Set of 3 document file folders made from 100% recycled cotton hand-marbled paper.`
    },
    {
      filename: "images (30).jpeg",
      seller: SELLER_DARSHAN,
      title: "Terracotta Hand-Painted Tea Kulhad Set (Set of 6)",
      category: "Ceramics & Pottery",
      is_corporate: false,
      price: 799.00,
      discounted_price: 599.00,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 39.00,
      occasion_tags: ["Ceramics & Pottery", "Under ₹500"],
      delivery_estimate: "3-5 business days",
      description: `Traditional earthenware chai kulhads hand-painted with festive terracotta colors.`
    },
    {
      filename: "images (31).jpeg",
      seller: SELLER_DG,
      title: "Brass Engraved Cocktail Shaker & Barware Set",
      category: "Corporate Gifting",
      is_corporate: true,
      corporate_category: "Client Gifts",
      price: 3499.00,
      discounted_price: 2999.00,
      moq: 1,
      accepts_branding: true,
      gift_wrap_available: true,
      gift_wrap_price: 99.00,
      occasion_tags: ["Corporate Gifting", "Luxury / Premium"],
      delivery_estimate: "4-6 business days",
      description: `3-piece brass cocktail shaker, peg measurer jigger, and ice tongs presented in a velvet crate.`
    },
    {
      filename: "images (32).jpeg",
      seller: SELLER_DARSHAN,
      title: "Handcrafted Beaded Statement Choker Necklace",
      category: "Handmade Jewelry",
      is_corporate: false,
      price: 1599.00,
      discounted_price: 1299.00,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 49.00,
      occasion_tags: ["Handmade Jewelry", "Wedding & Bridal"],
      delivery_estimate: "3-5 business days",
      description: `Multicolor glass seed bead choker necklace with adjustable silk thread tie.`
    },
    {
      filename: "images (33).jpeg",
      seller: SELLER_DG,
      title: "Hand-Carved Sheesham Wood Serving Tray",
      category: "Home Decor",
      is_corporate: false,
      price: 1399.00,
      discounted_price: 1099.00,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 49.00,
      occasion_tags: ["Home Decor", "Housewarming"],
      delivery_estimate: "3-5 business days",
      description: `Rectangle wooden serving tray featuring traditional floral brass wire inlay on handles.`
    },
    {
      filename: "images (34).jpeg",
      seller: SELLER_DARSHAN,
      title: "Personalized Wooden Wall Clock with Family Name",
      category: "Personalized Gifts",
      is_corporate: false,
      price: 1999.00,
      discounted_price: 1699.00,
      moq: 1,
      personalisation_instructions: "Specify Family Name & Established Year (e.g., The Sharma Family, Est. 2018).",
      gift_wrap_available: true,
      gift_wrap_price: 69.00,
      occasion_tags: ["Personalized Gifts", "Housewarming", "Anniversary Gifts"],
      delivery_estimate: "4-6 business days",
      description: `12-inch rustic wooden wall clock customized with laser-etched family name and establishment year.`
    },
    {
      filename: "images (35).jpeg",
      seller: SELLER_DG,
      title: "Organic Lemongrass & Mint Botanical Candle",
      category: "Candles & Fragrance",
      is_corporate: false,
      price: 699.00,
      discounted_price: 499.00,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 29.00,
      occasion_tags: ["Candles & Fragrance", "Under ₹500"],
      delivery_estimate: "2-4 business days",
      description: `Pure soy wax candle scented with fresh lemongrass and peppermint essential oils.`
    },
    {
      filename: "images (36).jpeg",
      seller: SELLER_DARSHAN,
      title: "Handloom Pure Cotton Block Printed Saree",
      category: "Textiles & Fabric",
      is_corporate: false,
      price: 2999.00,
      discounted_price: 2499.00,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 79.00,
      occasion_tags: ["Textiles & Fabric", "Festive / Rakhi", "Luxury / Premium"],
      delivery_estimate: "3-5 business days",
      description: `Authentic Mulmul soft cotton saree with traditional Dabu indigo block prints and matching blouse piece.`
    }
  ];

  let addedCount = 0;

  for (let i = 0; i < files.length; i++) {
    const filename = files[i];
    const srcPath = path.join(SOURCE_DIR, filename);

    // 1. Copy to public/uploads/products/
    const targetFilename = `user_gift_${i + 1}.jpeg`;
    const destPath = path.join(PUBLIC_UPLOADS_DIR, targetFilename);
    fs.copyFileSync(srcPath, destPath);

    const publicUrl = `/uploads/products/${targetFilename}`;

    // Find spec or generate default
    const spec = PRODUCT_SPECS.find(s => s.filename === filename) || {
      seller: i % 2 === 0 ? SELLER_DARSHAN : SELLER_DG,
      title: `Artisanal Handcrafted Gift Item #${i + 1}`,
      category: "Hampers & Gift Boxes",
      is_corporate: i % 3 === 0,
      corporate_category: "Client Gifts",
      price: 1499.00,
      discounted_price: 1199.00,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 49.00,
      occasion_tags: ["Hampers & Gift Boxes", "Festive / Rakhi"],
      delivery_estimate: "3-5 business days",
      description: `Exquisitely handcrafted artisan gift item created with premium materials and traditional techniques. Perfect for birthdays, anniversaries, corporate celebrations, or special festive moments.`
    };

    // 2. Insert into Supabase `products` table
    const { data: newProd, error: prodErr } = await supabase
      .from('products')
      .insert({
        seller_id: spec.seller,
        title: spec.title,
        description: spec.description,
        price: spec.price,
        discounted_price: spec.discounted_price,
        product_type: spec.personalisation_instructions ? 'custom' : 'direct',
        category: spec.category,
        occasion_tags: spec.occasion_tags || [],
        thumbnail_url: publicUrl,
        delivery_estimate: spec.delivery_estimate || '3-5 business days',
        shipping_cost: 0,
        moq: spec.moq || 1,
        gift_wrap_available: spec.gift_wrap_available ?? true,
        gift_wrap_price: spec.gift_wrap_price || 49.00,
        personalisation_instructions: spec.personalisation_instructions || null,
        accepts_branding: spec.accepts_branding ?? false,
        is_corporate: spec.is_corporate ?? false,
        corporate_category: spec.is_corporate ? (spec.corporate_category || 'Client Gifts') : null,
        is_published: true,
        is_archived: false
      })
      .select()
      .single();

    if (prodErr || !newProd) {
      console.error(`Error inserting product for ${filename}:`, prodErr?.message);
      continue;
    }

    // 3. Insert into `product_images` table
    await supabase.from('product_images').insert({
      product_id: newProd.id,
      image_url: publicUrl,
      sort_order: 0
    });

    addedCount++;
    console.log(`✓ [${addedCount}/${files.length}] Product created: "${spec.title}" (Seller: ${spec.seller === SELLER_DARSHAN ? 'darshangolechha0308@gmail.com' : 'dg@gmail.com'})`);
  }

  console.log(`\n=============================================`);
  console.log(`🎉 Successfully created ${addedCount} products from your 37 photos!`);
  console.log(`=============================================\n`);
}

main().catch(err => {
  console.error("Fatal error:", err);
});
