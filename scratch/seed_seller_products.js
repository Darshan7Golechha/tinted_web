const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL.trim();
const supabaseKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY).trim();
const supabase = createClient(supabaseUrl, supabaseKey);

// Video samples (working royalty-free MP4 streams)
const VIDEO_SAMPLES = [
  "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
  "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
  "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4",
  "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4",
  "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4"
];

// Seller definitions
const SELLERS = [
  {
    id: '90cd6eb7-7f47-41c5-af44-5a6558d3e6eb',
    store_name: 'Earthy Elegance',
    store_slug: 'earthy-elegance',
    city: 'Jaipur',
    state: 'Rajasthan',
    specialization_tags: ['Ceramics & Pottery', 'Eco-Friendly', 'Personalized Gifts', 'Corporate Gifting'],
    is_verified: true,
    is_bulk_ready: true,
    kyc_status: 'approved'
  },
  {
    id: 'c3b4b18a-2f96-4a35-bdc4-9ec9cd8b326f',
    store_name: 'Elegant Studio',
    store_slug: 'elegant-studio',
    city: 'Pune',
    state: 'Maharashtra',
    specialization_tags: ['Textiles & Weaving', 'Handcrafted Jewelry', 'Wedding & Bridal', 'Luxury / Premium'],
    is_verified: true,
    is_bulk_ready: false,
    kyc_status: 'approved'
  },
  {
    id: 'ea44e31f-df4a-43eb-bf04-7af8a229797f',
    store_name: 'Artisan Hub',
    store_slug: 'artisan-hub',
    city: 'Mumbai',
    state: 'Maharashtra',
    specialization_tags: ['Home Decor', 'Candles & Fragrance', 'Birthday Gifts', 'Anniversary Gifts'],
    is_verified: true,
    is_bulk_ready: true,
    kyc_status: 'approved'
  },
  {
    id: '5d604036-737f-4766-979d-c108825d0ebc',
    store_name: 'Heritage Crafts',
    store_slug: 'heritage-crafts',
    city: 'Ahmedabad',
    state: 'Gujarat',
    specialization_tags: ['Woodwork & Engraving', 'Leather Goods', 'Festive / Rakhi', 'Under ₹500'],
    is_verified: true,
    is_bulk_ready: true,
    kyc_status: 'approved'
  }
];

// Product Datasets per Seller (17 products each = 68 total)
const PRODUCTS_BY_SELLER = {
  // Seller 1: Earthy Elegance (Pottery, Terracotta, Planters, Corporate Sets)
  '90cd6eb7-7f47-41c5-af44-5a6558d3e6eb': [
    {
      title: "Handmade Terracotta Clay Teapot Set",
      description: "Authentic earthenware clay teapot handcrafted by master potters of Rajasthan. Retains natural flavor and aroma of tea.",
      price: 1299.00,
      discounted_price: 999.00,
      product_type: "direct",
      category: "Ceramics & Pottery",
      occasion_tags: ["Housewarming", "Birthday", "Festive / Rakhi"],
      delivery_estimate: "3-5 business days",
      shipping_cost: 0,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 49.00,
      images: [
        "https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?auto=format&fit=crop&w=800&q=80",
        "https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&w=800&q=80",
        "https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?auto=format&fit=crop&w=800&q=80"
      ],
      video_url: VIDEO_SAMPLES[0],
      variants: [
        { type: "Capacity", name: "600 ml", price_modifier: 0 },
        { type: "Capacity", name: "1000 ml", price_modifier: 300 }
      ]
    },
    {
      title: "Rustic Ceramic Coffee Mugs (Set of 2)",
      description: "Dual-toned glazed ceramic mugs handcrafted with organic speckled clay. Dishwasher and microwave safe.",
      price: 849.00,
      discounted_price: 699.00,
      product_type: "direct",
      category: "Ceramics & Pottery",
      occasion_tags: ["Anniversary Gifts", "Birthday Gifts"],
      delivery_estimate: "2-4 business days",
      shipping_cost: 0,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 39.00,
      images: [
        "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=800&q=80",
        "https://images.unsplash.com/photo-1577937927133-66ef06acdf18?auto=format&fit=crop&w=800&q=80"
      ],
      variants: [
        { type: "Color", name: "Oatmeal Beige", price_modifier: 0 },
        { type: "Color", name: "Matte Charcoal", price_modifier: 50 }
      ]
    },
    {
      title: "Hand-Painted Floral Ceramic Dinner Plate Set",
      description: "Intricately hand-painted ceramic plates featuring traditional Jaipuri blue pottery patterns.",
      price: 2499.00,
      discounted_price: 2199.00,
      product_type: "made_to_order",
      category: "Ceramics & Pottery",
      occasion_tags: ["Wedding & Bridal", "Housewarming"],
      delivery_estimate: "5-7 business days",
      shipping_cost: 99.00,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 99.00,
      images: [
        "https://images.unsplash.com/photo-1610701596007-11502861dcfa?auto=format&fit=crop&w=800&q=80",
        "https://images.unsplash.com/photo-1590059529362-e64e528d227b?auto=format&fit=crop&w=800&q=80"
      ],
      variants: [
        { type: "Set Size", name: "Set of 4", price_modifier: 0 },
        { type: "Set Size", name: "Set of 6", price_modifier: 1000 }
      ]
    },
    {
      title: "Hand-Carved Stone Succulent Planter",
      description: "Natural soapstone planter carved with geometric lattice work. Perfect for desk greenery.",
      price: 599.00,
      discounted_price: null,
      product_type: "direct",
      category: "Home Decor",
      occasion_tags: ["Corporate Gifting", "Under ₹500"],
      delivery_estimate: "3-4 business days",
      shipping_cost: 49.00,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 29.00,
      images: [
        "https://images.unsplash.com/photo-1485955900006-10f4d324d411?auto=format&fit=crop&w=800&q=80",
        "https://images.unsplash.com/photo-1509937528035-ad76254b0356?auto=format&fit=crop&w=800&q=80"
      ],
      variants: [
        { type: "Shape", name: "Hexagon", price_modifier: 0 },
        { type: "Shape", name: "Cylinder", price_modifier: 0 }
      ]
    },
    {
      title: "Handmade Ceramic Ramen Bowl with Chopsticks",
      description: "Deep artisanal ceramic noodle bowl with integrated chopstick rest notch.",
      price: 1199.00,
      discounted_price: 999.00,
      product_type: "direct",
      category: "Ceramics & Pottery",
      occasion_tags: ["Birthday Gifts", "Personalized Gifts"],
      delivery_estimate: "3-5 business days",
      shipping_cost: 0,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 49.00,
      images: [
        "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=800&q=80",
        "https://images.unsplash.com/photo-1617196034796-73dfa7b1fd56?auto=format&fit=crop&w=800&q=80"
      ],
      variants: [
        { type: "Finish", name: "Midnight Blue", price_modifier: 0 },
        { type: "Finish", name: "Emerald Glaze", price_modifier: 50 }
      ]
    },
    {
      title: "Eco-Friendly Terracotta Serving Jug",
      description: "Traditional earthen water jug designed to keep water naturally chilled.",
      price: 799.00,
      discounted_price: 649.00,
      product_type: "direct",
      category: "Ceramics & Pottery",
      occasion_tags: ["Eco-Friendly", "Housewarming"],
      delivery_estimate: "3-5 business days",
      shipping_cost: 0,
      moq: 1,
      gift_wrap_available: false,
      images: [
        "https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?auto=format&fit=crop&w=800&q=80"
      ],
      variants: [
        { type: "Volume", name: "1.5 Liters", price_modifier: 0 },
        { type: "Volume", name: "2.5 Liters", price_modifier: 200 }
      ]
    },
    {
      title: "Artisanal Speckled Pasta Plates",
      description: "Wide brim stoneware pasta dish thrown by hand with natural earth glazes.",
      price: 1899.00,
      discounted_price: 1599.00,
      product_type: "direct",
      category: "Ceramics & Pottery",
      occasion_tags: ["Wedding & Bridal", "Anniversary Gifts"],
      delivery_estimate: "4-6 business days",
      shipping_cost: 0,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 59.00,
      images: [
        "https://images.unsplash.com/photo-1530603776148-f84234d5b1c3?auto=format&fit=crop&w=800&q=80"
      ],
      variants: [
        { type: "Set Size", name: "Pair (2 Plates)", price_modifier: 0 },
        { type: "Set Size", name: "Set of 4", price_modifier: 1400 }
      ]
    },
    {
      title: "Custom Monogrammed Ceramic Mug",
      description: "Personalized ceramic mug with gold foil initials hand-gilded after glazing.",
      price: 699.00,
      discounted_price: null,
      product_type: "custom",
      personalisation_instructions: "Please enter up to 3 initials for gold gilding.",
      category: "Personalized Gifts",
      occasion_tags: ["Personalized Gifts", "Birthday Gifts", "Corporate Gifting"],
      delivery_estimate: "4-6 business days",
      shipping_cost: 0,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 49.00,
      images: [
        "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=800&q=80"
      ],
      variants: [
        { type: "Color", name: "Ivory & Gold", price_modifier: 0 },
        { type: "Color", name: "Blush Pink & Gold", price_modifier: 50 }
      ]
    },
    {
      title: "Terracotta Table Top Fondue Set",
      description: "Miniature earthenware fondue warmer for chocolate or cheese night.",
      price: 1499.00,
      discounted_price: 1299.00,
      product_type: "direct",
      category: "Ceramics & Pottery",
      occasion_tags: ["Anniversary Gifts", "Valentine's Day"],
      delivery_estimate: "3-5 business days",
      shipping_cost: 0,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 49.00,
      images: [
        "https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&w=800&q=80"
      ],
      variants: []
    },
    {
      title: "Corporate Artisanal Desk Planter Set",
      description: "Bulk ready customized stone and terracotta planters engraved with corporate logos.",
      price: 1999.00,
      discounted_price: 1799.00,
      product_type: "custom",
      accepts_branding: true,
      is_corporate: true,
      corporate_category: "Eco Friendly Gifts",
      category: "Corporate Gifting",
      occasion_tags: ["Corporate Gifting"],
      delivery_estimate: "7-10 business days",
      shipping_cost: 0,
      moq: 10,
      gift_wrap_available: true,
      gift_wrap_price: 99.00,
      images: [
        "https://images.unsplash.com/photo-1485955900006-10f4d324d411?auto=format&fit=crop&w=800&q=80"
      ],
      variants: []
    },
    {
      title: "Blue Pottery Hand-Decorated Oil Burner",
      description: "Traditional Jaipuri blue pottery aroma diffuser burner with lattice cutouts.",
      price: 499.00,
      discounted_price: 399.00,
      product_type: "direct",
      category: "Home Decor",
      occasion_tags: ["Under ₹500", "Festive / Rakhi"],
      delivery_estimate: "3-5 business days",
      shipping_cost: 49.00,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 29.00,
      images: [
        "https://images.unsplash.com/photo-1610701596007-11502861dcfa?auto=format&fit=crop&w=800&q=80"
      ],
      variants: []
    },
    {
      title: "Hand-Thrown Ceramic Spice Jars Set",
      description: "Set of 4 airtight earthenware jars with wooden lids for kitchen organization.",
      price: 1399.00,
      discounted_price: 1199.00,
      product_type: "direct",
      category: "Ceramics & Pottery",
      occasion_tags: ["Housewarming"],
      delivery_estimate: "3-5 business days",
      shipping_cost: 0,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 49.00,
      images: [
        "https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?auto=format&fit=crop&w=800&q=80"
      ],
      variants: []
    },
    {
      title: "Glazed Clay Espresso Cups (Set of 4)",
      description: "Shot sized ceramic espresso demitasses handcrafted with textured base.",
      price: 899.00,
      discounted_price: 749.00,
      product_type: "direct",
      category: "Ceramics & Pottery",
      occasion_tags: ["Birthday Gifts"],
      delivery_estimate: "3-4 business days",
      shipping_cost: 0,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 39.00,
      images: [
        "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=800&q=80"
      ],
      variants: []
    },
    {
      title: "Handmade Terracotta Serving Platter",
      description: "Large oval serving dish fired in clay pit kilns for rustic entertaining.",
      price: 1699.00,
      discounted_price: null,
      product_type: "direct",
      category: "Ceramics & Pottery",
      occasion_tags: ["Festive / Rakhi", "Housewarming"],
      delivery_estimate: "4-6 business days",
      shipping_cost: 0,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 59.00,
      images: [
        "https://images.unsplash.com/photo-1530603776148-f84234d5b1c3?auto=format&fit=crop&w=800&q=80"
      ],
      variants: []
    },
    {
      title: "Artisan Ceramic Matcha Whisking Bowl",
      description: "Spouted ceramic bowl specifically designed for whisking traditional green tea.",
      price: 1099.00,
      discounted_price: 899.00,
      product_type: "direct",
      category: "Ceramics & Pottery",
      occasion_tags: ["Eco-Friendly"],
      delivery_estimate: "3-5 business days",
      shipping_cost: 0,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 39.00,
      images: [
        "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=800&q=80"
      ],
      variants: []
    },
    {
      title: "Handmade Ceramic Water Pitcher & Tumbler Set",
      description: "Earthy water carafe with 2 matching clay tumblers.",
      price: 1799.00,
      discounted_price: 1499.00,
      product_type: "direct",
      category: "Ceramics & Pottery",
      occasion_tags: ["Housewarming"],
      delivery_estimate: "4-5 business days",
      shipping_cost: 0,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 69.00,
      images: [
        "https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?auto=format&fit=crop&w=800&q=80"
      ],
      variants: []
    },
    {
      title: "Sculptural Clay Flower Vase",
      description: "Modern organic form ceramic vase handcrafted in matte earthenware glaze.",
      price: 1599.00,
      discounted_price: 1299.00,
      product_type: "direct",
      category: "Home Decor",
      occasion_tags: ["Anniversary Gifts", "Housewarming"],
      delivery_estimate: "3-5 business days",
      shipping_cost: 0,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 49.00,
      images: [
        "https://images.unsplash.com/photo-1581783342308-f792dbdd27c5?auto=format&fit=crop&w=800&q=80"
      ],
      variants: []
    }
  ],

  // Seller 2: Elegant Studio (Textiles, Handloom Scarves, Luxury Jewelry)
  'c3b4b18a-2f96-4a35-bdc4-9ec9cd8b326f': [
    {
      title: "Pure Handloom Silk Banarasi Stole",
      description: "Authentic hand-woven pure silk stole with antique zari borders from Varanasi weavers.",
      price: 3499.00,
      discounted_price: 2999.00,
      product_type: "direct",
      category: "Textiles & Fabric",
      occasion_tags: ["Wedding & Bridal", "Festive / Rakhi", "Luxury / Premium"],
      delivery_estimate: "3-5 business days",
      shipping_cost: 0,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 99.00,
      images: [
        "https://images.unsplash.com/photo-1601924994987-69e26d50dc26?auto=format&fit=crop&w=800&q=80",
        "https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=800&q=80"
      ],
      video_url: VIDEO_SAMPLES[1],
      variants: [
        { type: "Color", name: "Royal Emerald", price_modifier: 0 },
        { type: "Color", name: "Deep Ruby", price_modifier: 0 },
        { type: "Color", name: "Midnight Navy", price_modifier: 200 }
      ]
    },
    {
      title: "Hand-Embroidered Chanderi Dupatta",
      description: "Lightweight sheer Chanderi fabric adorned with intricate zardozi needlework.",
      price: 2199.00,
      discounted_price: 1899.00,
      product_type: "made_to_order",
      category: "Textiles & Fabric",
      occasion_tags: ["Wedding & Bridal", "Festive / Rakhi"],
      delivery_estimate: "5-7 business days",
      shipping_cost: 0,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 79.00,
      images: [
        "https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&w=800&q=80",
        "https://images.unsplash.com/photo-1601924994987-69e26d50dc26?auto=format&fit=crop&w=800&q=80"
      ],
      variants: [
        { type: "Length", name: "2.25 Meters", price_modifier: 0 },
        { type: "Length", name: "2.50 Meters", price_modifier: 300 }
      ]
    },
    {
      title: "Oxidized Silver Kundan Jhumka Earrings",
      description: "Artisan handcrafted silver jhumkas studded with faux pearls and Kundan stones.",
      price: 1299.00,
      discounted_price: 999.00,
      product_type: "direct",
      category: "Handmade Jewelry",
      occasion_tags: ["Wedding & Bridal", "Anniversary Gifts", "Birthday Gifts"],
      delivery_estimate: "2-4 business days",
      shipping_cost: 0,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 49.00,
      images: [
        "https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=800&q=80",
        "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=800&q=80"
      ],
      variants: [
        { type: "Finish", name: "Antique Silver", price_modifier: 0 },
        { type: "Finish", name: "Gold Polish", price_modifier: 150 }
      ]
    },
    {
      title: "Handwoven Pashmina Wool Shawl",
      description: "100% fine Kashmiri Pashmina wool shawl with classic Sozni hand embroidery.",
      price: 4999.00,
      discounted_price: 4299.00,
      product_type: "direct",
      category: "Textiles & Fabric",
      occasion_tags: ["Luxury / Premium", "Anniversary Gifts"],
      delivery_estimate: "3-5 business days",
      shipping_cost: 0,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 149.00,
      images: [
        "https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=800&q=80"
      ],
      variants: []
    },
    {
      title: "Handcrafted Brass Pearl Choker Necklace Set",
      description: "Statement collar choker featuring freshwater pearls and brass filigree work.",
      price: 2799.00,
      discounted_price: 2399.00,
      product_type: "direct",
      category: "Handmade Jewelry",
      occasion_tags: ["Wedding & Bridal", "Luxury / Premium"],
      delivery_estimate: "3-5 business days",
      shipping_cost: 0,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 99.00,
      images: [
        "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=800&q=80"
      ],
      variants: []
    },
    {
      title: "Block Printed Cotton Table Linen Runner Set",
      description: "Sanganeri hand-block printed cotton table runner with 6 matching napkins.",
      price: 1499.00,
      discounted_price: 1199.00,
      product_type: "direct",
      category: "Textiles & Fabric",
      occasion_tags: ["Housewarming", "Festive / Rakhi"],
      delivery_estimate: "3-5 business days",
      shipping_cost: 0,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 49.00,
      images: [
        "https://images.unsplash.com/photo-1601924994987-69e26d50dc26?auto=format&fit=crop&w=800&q=80"
      ],
      variants: []
    },
    {
      title: "Handmade Macrame Wall Hanging Tapestry",
      description: "Woven cotton cord boho macrame art piece on driftwood stick.",
      price: 1699.00,
      discounted_price: 1399.00,
      product_type: "direct",
      category: "Home Decor",
      occasion_tags: ["Housewarming", "Birthday Gifts"],
      delivery_estimate: "4-6 business days",
      shipping_cost: 0,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 49.00,
      images: [
        "https://images.unsplash.com/photo-1528458909336-e7a0adfac1d5?auto=format&fit=crop&w=800&q=80"
      ],
      variants: []
    },
    {
      title: "Raw Silk Embroidered Cushion Covers (Set of 2)",
      description: "Vibrant raw silk cushion covers with mirror work embroidery.",
      price: 1199.00,
      discounted_price: 949.00,
      product_type: "direct",
      category: "Textiles & Fabric",
      occasion_tags: ["Festive / Rakhi", "Housewarming"],
      delivery_estimate: "3-5 business days",
      shipping_cost: 0,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 39.00,
      images: [
        "https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&w=800&q=80"
      ],
      variants: []
    },
    {
      title: "Handcrafted Thread & Bead Statement Bracelet",
      description: "Adjustable silk thread cuff woven with semiprecious beads.",
      price: 699.00,
      discounted_price: 499.00,
      product_type: "direct",
      category: "Handmade Jewelry",
      occasion_tags: ["Birthday Gifts", "Under ₹500"],
      delivery_estimate: "2-4 business days",
      shipping_cost: 49.00,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 29.00,
      images: [
        "https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=800&q=80"
      ],
      variants: []
    },
    {
      title: "Kalamkari Hand-Painted Cotton Scarf",
      description: "Natural vegetable dye painted cotton scarf depicting traditional mythological motifs.",
      price: 1299.00,
      discounted_price: 999.00,
      product_type: "direct",
      category: "Textiles & Fabric",
      occasion_tags: ["Eco-Friendly"],
      delivery_estimate: "3-5 business days",
      shipping_cost: 0,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 39.00,
      images: [
        "https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=800&q=80"
      ],
      variants: []
    },
    {
      title: "Custom Monogrammed Velvet Jewelry Pouch",
      description: "Luxurious velvet drawstring pouch embroidered with custom initials.",
      price: 499.00,
      discounted_price: null,
      product_type: "custom",
      personalisation_instructions: "Specify initials to embroider.",
      category: "Personalized Gifts",
      occasion_tags: ["Personalized Gifts", "Under ₹500", "Wedding & Bridal"],
      delivery_estimate: "4-6 business days",
      shipping_cost: 49.00,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 29.00,
      images: [
        "https://images.unsplash.com/photo-1601924994987-69e26d50dc26?auto=format&fit=crop&w=800&q=80"
      ],
      variants: []
    },
    {
      title: "Silver Filigree Drop Earrings",
      description: "Delicate Cuttack silver wire filigree teardrop earrings.",
      price: 1599.00,
      discounted_price: 1299.00,
      product_type: "direct",
      category: "Handmade Jewelry",
      occasion_tags: ["Anniversary Gifts"],
      delivery_estimate: "3-5 business days",
      shipping_cost: 0,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 49.00,
      images: [
        "https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=800&q=80"
      ],
      variants: []
    },
    {
      title: "Kantha Stitch Patchwork Throw Blanket",
      description: "Recycled vintage sari cotton throw sewn with traditional running Kantha stitches.",
      price: 2899.00,
      discounted_price: 2499.00,
      product_type: "direct",
      category: "Textiles & Fabric",
      occasion_tags: ["Eco-Friendly", "Housewarming"],
      delivery_estimate: "4-6 business days",
      shipping_cost: 0,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 79.00,
      images: [
        "https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&w=800&q=80"
      ],
      variants: []
    },
    {
      title: "Handcrafted Brass Anklet Pair (Payal)",
      description: "Traditional ghungroo chiming brass payal handcrafted by tribal artisans.",
      price: 899.00,
      discounted_price: 699.00,
      product_type: "direct",
      category: "Handmade Jewelry",
      occasion_tags: ["Festive / Rakhi"],
      delivery_estimate: "3-4 business days",
      shipping_cost: 0,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 39.00,
      images: [
        "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=800&q=80"
      ],
      variants: []
    },
    {
      title: "Terracotta & Silk Thread Pendant Necklace",
      description: "Fired clay central pendant hand-painted and strung on braided silk threads.",
      price: 749.00,
      discounted_price: 599.00,
      product_type: "direct",
      category: "Handmade Jewelry",
      occasion_tags: ["Birthday Gifts"],
      delivery_estimate: "3-5 business days",
      shipping_cost: 0,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 39.00,
      images: [
        "https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=800&q=80"
      ],
      variants: []
    },
    {
      title: "Block Printed Cotton Kimono Robe",
      description: "Breathable lightweight Jaipur cotton lounge kimono with waist tie.",
      price: 1999.00,
      discounted_price: 1699.00,
      product_type: "direct",
      category: "Textiles & Fabric",
      occasion_tags: ["Birthday Gifts", "Luxury / Premium"],
      delivery_estimate: "3-5 business days",
      shipping_cost: 0,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 59.00,
      images: [
        "https://images.unsplash.com/photo-1601924994987-69e26d50dc26?auto=format&fit=crop&w=800&q=80"
      ],
      variants: []
    },
    {
      title: "Handwoven Jute & Cotton Floor Rug (3x5 ft)",
      description: "Natural braided jute fiber woven with upcycled cotton rags.",
      price: 3299.00,
      discounted_price: 2799.00,
      product_type: "direct",
      category: "Home Decor",
      occasion_tags: ["Eco-Friendly", "Housewarming"],
      delivery_estimate: "5-7 business days",
      shipping_cost: 0,
      moq: 1,
      gift_wrap_available: false,
      images: [
        "https://images.unsplash.com/photo-1528458909336-e7a0adfac1d5?auto=format&fit=crop&w=800&q=80"
      ],
      variants: []
    }
  ],

  // Seller 3: Artisan Hub (Candles, Home Decor, Hampers, Resin Art)
  'ea44e31f-df4a-43eb-bf04-7af8a229797f': [
    {
      title: "Luxury Botanical Scented Soy Candle in Amber Glass",
      description: "Hand-poured 100% natural soy wax candle infused with lavender, sandalwood, and dried botanical petals.",
      price: 899.00,
      discounted_price: 699.00,
      product_type: "direct",
      category: "Candles & Fragrance",
      occasion_tags: ["Candles & Fragrance", "Birthday Gifts", "Anniversary Gifts"],
      delivery_estimate: "2-4 business days",
      shipping_cost: 0,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 49.00,
      images: [
        "https://images.unsplash.com/photo-1603006905003-be475563bc59?auto=format&fit=crop&w=800&q=80",
        "https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&w=800&q=80"
      ],
      video_url: VIDEO_SAMPLES[2],
      variants: [
        { type: "Scent", name: "French Lavender & Vanilla", price_modifier: 0 },
        { type: "Scent", name: "Mysore Sandalwood & Cedar", price_modifier: 50 },
        { type: "Scent", name: "Jasmine Blossom", price_modifier: 50 }
      ]
    },
    {
      title: "Handcrafted Ocean Resin Art Coasters (Set of 4)",
      description: "Crystal clear epoxy resin layered with teal pigments and genuine beach sand over acacia wood bases.",
      price: 1499.00,
      discounted_price: 1199.00,
      product_type: "direct",
      category: "Home Decor",
      occasion_tags: ["Housewarming", "Birthday Gifts"],
      delivery_estimate: "3-5 business days",
      shipping_cost: 0,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 49.00,
      images: [
        "https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=800&q=80",
        "https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=800&q=80"
      ],
      variants: [
        { type: "Shape", name: "Square", price_modifier: 0 },
        { type: "Shape", name: "Round", price_modifier: 0 }
      ]
    },
    {
      title: "Customized Festive Artisanal Gift Box Hamper",
      description: "Curated pamper crate containing soy candle, bath salts, artisanal honey jar, and handwoven napkin.",
      price: 2999.00,
      discounted_price: 2499.00,
      product_type: "custom",
      personalisation_instructions: "Include gift card note message (max 200 characters).",
      category: "Hampers & Gift Boxes",
      occasion_tags: ["Hampers & Gift Boxes", "Festive / Rakhi", "Corporate Gifting"],
      delivery_estimate: "4-6 business days",
      shipping_cost: 0,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 99.00,
      images: [
        "https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=800&q=80",
        "https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=800&q=80"
      ],
      variants: []
    },
    {
      title: "Pressed Flower Floating Glass Photo Frame",
      description: "Brass double-glass frame preserving dried natural wildflowers.",
      price: 1199.00,
      discounted_price: 999.00,
      product_type: "direct",
      category: "Home Decor",
      occasion_tags: ["Anniversary Gifts", "Birthday Gifts"],
      delivery_estimate: "3-5 business days",
      shipping_cost: 0,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 49.00,
      images: [
        "https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=800&q=80"
      ],
      variants: []
    },
    {
      title: "Hand-Poured Concrete Bubble Candle",
      description: "Trendy aesthetic pillar candle paired with concrete minimalist holder.",
      price: 499.00,
      discounted_price: 399.00,
      product_type: "direct",
      category: "Candles & Fragrance",
      occasion_tags: ["Under ₹500", "Birthday Gifts"],
      delivery_estimate: "2-4 business days",
      shipping_cost: 49.00,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 29.00,
      images: [
        "https://images.unsplash.com/photo-1603006905003-be475563bc59?auto=format&fit=crop&w=800&q=80"
      ],
      variants: []
    },
    {
      title: "Resin & Wood Wall Clock with Silent Movement",
      description: "12-inch handcrafted teak wood and blue ocean resin wall clock.",
      price: 3499.00,
      discounted_price: 2899.00,
      product_type: "made_to_order",
      category: "Home Decor",
      occasion_tags: ["Housewarming", "Luxury / Premium"],
      delivery_estimate: "6-8 business days",
      shipping_cost: 0,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 99.00,
      images: [
        "https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=800&q=80"
      ],
      variants: []
    },
    {
      title: "Organic Reed Diffuser Set with Essential Oils",
      description: "Rattan reed sticks with 100ml cold-pressed citrus aromatherapy oil.",
      price: 999.00,
      discounted_price: 799.00,
      product_type: "direct",
      category: "Candles & Fragrance",
      occasion_tags: ["Eco-Friendly", "Housewarming"],
      delivery_estimate: "3-5 business days",
      shipping_cost: 0,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 39.00,
      images: [
        "https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&w=800&q=80"
      ],
      variants: []
    },
    {
      title: "Brass Lotus Urli Bowl for Floating Flowers",
      description: "Traditional handcrafted brass bowl for entryway decor.",
      price: 1899.00,
      discounted_price: 1599.00,
      product_type: "direct",
      category: "Home Decor",
      occasion_tags: ["Festive / Rakhi", "Housewarming"],
      delivery_estimate: "3-5 business days",
      shipping_cost: 0,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 59.00,
      images: [
        "https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=800&q=80"
      ],
      variants: []
    },
    {
      title: "Relaxation Spa Self-Care Gift Hamper",
      description: "Includes organic bath bomb, soy votive candles, body butter & loofah.",
      price: 1999.00,
      discounted_price: 1699.00,
      product_type: "direct",
      category: "Hampers & Gift Boxes",
      occasion_tags: ["Hampers & Gift Boxes", "Birthday Gifts"],
      delivery_estimate: "3-5 business days",
      shipping_cost: 0,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 69.00,
      images: [
        "https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=800&q=80"
      ],
      variants: []
    },
    {
      title: "Handmade Scented Wax Melts (Pack of 12)",
      description: "Aromatic soy wax melts shaped like flowers for wax warmers.",
      price: 399.00,
      discounted_price: null,
      product_type: "direct",
      category: "Candles & Fragrance",
      occasion_tags: ["Under ₹500"],
      delivery_estimate: "2-4 business days",
      shipping_cost: 49.00,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 29.00,
      images: [
        "https://images.unsplash.com/photo-1603006905003-be475563bc59?auto=format&fit=crop&w=800&q=80"
      ],
      variants: []
    },
    {
      title: "Macrame Plant Hangers (Set of 2)",
      description: "Sturdy braided cotton rope plant holders for indoor garden display.",
      price: 799.00,
      discounted_price: 649.00,
      product_type: "direct",
      category: "Home Decor",
      occasion_tags: ["Eco-Friendly"],
      delivery_estimate: "3-5 business days",
      shipping_cost: 0,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 39.00,
      images: [
        "https://images.unsplash.com/photo-1528458909336-e7a0adfac1d5?auto=format&fit=crop&w=800&q=80"
      ],
      variants: []
    },
    {
      title: "Hand-Carved Wooden Jewelry Keepsake Box",
      description: "Sheesham wood box with brass inlay detailing and velvet lining.",
      price: 1299.00,
      discounted_price: 999.00,
      product_type: "direct",
      category: "Home Decor",
      occasion_tags: ["Anniversary Gifts", "Birthday Gifts"],
      delivery_estimate: "3-5 business days",
      shipping_cost: 0,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 49.00,
      images: [
        "https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=800&q=80"
      ],
      variants: []
    },
    {
      title: "Gourmet Artisanal Tea & Honey Gift Box",
      description: "Loose leaf Darjeeling teas paired with organic wildflower honey jar.",
      price: 1799.00,
      discounted_price: 1499.00,
      product_type: "direct",
      category: "Hampers & Gift Boxes",
      occasion_tags: ["Corporate Gifting", "Festive / Rakhi"],
      delivery_estimate: "3-5 business days",
      shipping_cost: 0,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 59.00,
      images: [
        "https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=800&q=80"
      ],
      variants: []
    },
    {
      title: "Handcrafted Mosaic Glass Candle Lantern",
      description: "Stained glass t-light lantern casting colorful warm shadows.",
      price: 899.00,
      discounted_price: 749.00,
      product_type: "direct",
      category: "Home Decor",
      occasion_tags: ["Festive / Rakhi", "Housewarming"],
      delivery_estimate: "3-5 business days",
      shipping_cost: 0,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 39.00,
      images: [
        "https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&w=800&q=80"
      ],
      variants: []
    },
    {
      title: "Custom Wooden Name & Date Calendar Keychain",
      description: "Engraved wooden keychain with custom date highlight.",
      price: 349.00,
      discounted_price: null,
      product_type: "custom",
      personalisation_instructions: "Specify name and special date (DD/MM/YYYY).",
      category: "Personalized Gifts",
      occasion_tags: ["Under ₹500", "Anniversary Gifts"],
      delivery_estimate: "3-5 business days",
      shipping_cost: 49.00,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 19.00,
      images: [
        "https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=800&q=80"
      ],
      variants: []
    },
    {
      title: "Smokeless Beeswax Taper Candles (Set of 6)",
      description: "100% pure natural honey-scented beeswax dinner candles.",
      price: 699.00,
      discounted_price: 549.00,
      product_type: "direct",
      category: "Candles & Fragrance",
      occasion_tags: ["Eco-Friendly"],
      delivery_estimate: "2-4 business days",
      shipping_cost: 0,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 29.00,
      images: [
        "https://images.unsplash.com/photo-1603006905003-be475563bc59?auto=format&fit=crop&w=800&q=80"
      ],
      variants: []
    },
    {
      title: "Resin & Pressed Fern Bookmark",
      description: "Transparent resin bookmark preserving real botanical leaves.",
      price: 299.00,
      discounted_price: null,
      product_type: "direct",
      category: "Home Decor",
      occasion_tags: ["Under ₹500", "Birthday Gifts"],
      delivery_estimate: "2-3 business days",
      shipping_cost: 39.00,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 19.00,
      images: [
        "https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=800&q=80"
      ],
      variants: []
    }
  ],

  // Seller 4: Heritage Crafts (Woodwork, Leather Journals, Stationery, Custom Gifts)
  '5d604036-737f-4766-979d-c108825d0ebc': [
    {
      title: "Hand-Stitched Vintage Genuine Leather Journal",
      description: "Handmade full-grain leather notebook with deckle-edge handmade recycled cotton paper pages.",
      price: 1299.00,
      discounted_price: 999.00,
      product_type: "direct",
      category: "Stationery & Paper",
      occasion_tags: ["Personalized Gifts", "Birthday Gifts", "Corporate Gifting"],
      delivery_estimate: "3-5 business days",
      shipping_cost: 0,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 49.00,
      images: [
        "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=800&q=80",
        "https://images.unsplash.com/photo-1589829085413-56de8ae18c73?auto=format&fit=crop&w=800&q=80"
      ],
      video_url: VIDEO_SAMPLES[3],
      variants: [
        { type: "Page Type", name: "Unlined Blank", price_modifier: 0 },
        { type: "Page Type", name: "Ruled Journal", price_modifier: 50 },
        { type: "Cover Color", name: "Rustic Tan", price_modifier: 0 },
        { type: "Cover Color", name: "Dark Walnut", price_modifier: 50 }
      ]
    },
    {
      title: "Custom Laser Engraved Teak Wood Desk Organizer",
      description: "Solid teak desktop organizer with phone stand, pen slots, and watch tray. Personalization available.",
      price: 1899.00,
      discounted_price: 1599.00,
      product_type: "custom",
      personalisation_instructions: "Specify text or name for laser engraving on the front panel.",
      accepts_branding: true,
      is_corporate: true,
      corporate_category: "Client Gifts",
      category: "Personalized Gifts",
      occasion_tags: ["Corporate Gifting", "Birthday Gifts", "Personalized Gifts"],
      delivery_estimate: "4-6 business days",
      shipping_cost: 0,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 69.00,
      images: [
        "https://images.unsplash.com/photo-1589829085413-56de8ae18c73?auto=format&fit=crop&w=800&q=80",
        "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=800&q=80"
      ],
      variants: [
        { type: "Finish", name: "Natural Matte", price_modifier: 0 },
        { type: "Finish", name: "Dark Mahogany", price_modifier: 100 }
      ]
    },
    {
      title: "Handcrafted Brass Engraved Nameplate for Home",
      description: "Heavy solid brass door plaque deeply etched with custom family name and house number.",
      price: 2499.00,
      discounted_price: 2199.00,
      product_type: "custom",
      personalisation_instructions: "Line 1: Name, Line 2: House No / Subtitle.",
      category: "Personalized Gifts",
      occasion_tags: ["Housewarming", "Personalized Gifts"],
      delivery_estimate: "6-8 business days",
      shipping_cost: 0,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 99.00,
      images: [
        "https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=800&q=80"
      ],
      variants: []
    },
    {
      title: "Artisanal Wooden Block Stamp Set",
      description: "Set of 5 hand-carved Sheesham wood textile stamps for paper and fabric crafting.",
      price: 799.00,
      discounted_price: 599.00,
      product_type: "direct",
      category: "Stationery & Paper",
      occasion_tags: ["Eco-Friendly"],
      delivery_estimate: "3-4 business days",
      shipping_cost: 0,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 39.00,
      images: [
        "https://images.unsplash.com/photo-1589829085413-56de8ae18c73?auto=format&fit=crop&w=800&q=80"
      ],
      variants: []
    },
    {
      title: "Handmade Marbled Paper Stationery Set",
      description: "Includes 10 hand-marbled note cards with matching envelopes in a gift box.",
      price: 649.00,
      discounted_price: 499.00,
      product_type: "direct",
      category: "Stationery & Paper",
      occasion_tags: ["Under ₹500", "Birthday Gifts"],
      delivery_estimate: "3-5 business days",
      shipping_cost: 0,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 29.00,
      images: [
        "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=800&q=80"
      ],
      variants: []
    },
    {
      title: "Hand-Carved Wooden Serving Trays Set of 2",
      description: "Mango wood nesting trays featuring hand-carved floral brass inlay.",
      price: 1999.00,
      discounted_price: 1699.00,
      product_type: "direct",
      category: "Home Decor",
      occasion_tags: ["Housewarming", "Festive / Rakhi"],
      delivery_estimate: "4-6 business days",
      shipping_cost: 0,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 69.00,
      images: [
        "https://images.unsplash.com/photo-1589829085413-56de8ae18c73?auto=format&fit=crop&w=800&q=80"
      ],
      variants: []
    },
    {
      title: "Slim Leather Cardholder Wallet",
      description: "Vegetable tanned leather minimum card wallet with 4 slots and cash pocket.",
      price: 599.00,
      discounted_price: 449.00,
      product_type: "direct",
      category: "Personalized Gifts",
      occasion_tags: ["Under ₹500", "Birthday Gifts"],
      delivery_estimate: "2-4 business days",
      shipping_cost: 0,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 29.00,
      images: [
        "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=800&q=80"
      ],
      variants: []
    },
    {
      title: "Wooden Spice Box (Masala Dabba)",
      description: "Traditional 9-container wooden spice box with glass viewing lid.",
      price: 1499.00,
      discounted_price: 1249.00,
      product_type: "direct",
      category: "Home Decor",
      occasion_tags: ["Housewarming"],
      delivery_estimate: "3-5 business days",
      shipping_cost: 0,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 49.00,
      images: [
        "https://images.unsplash.com/photo-1589829085413-56de8ae18c73?auto=format&fit=crop&w=800&q=80"
      ],
      variants: []
    },
    {
      title: "Custom Engraved Wooden Pen Box & Rollerball Pen",
      description: "Natural rosewood pen in a matching laser engraved presentation box.",
      price: 999.00,
      discounted_price: 799.00,
      product_type: "custom",
      personalisation_instructions: "Enter name to engrave on pen.",
      accepts_branding: true,
      is_corporate: true,
      corporate_category: "Employee Gifts",
      category: "Corporate Gifting",
      occasion_tags: ["Corporate Gifting", "Personalized Gifts"],
      delivery_estimate: "4-5 business days",
      shipping_cost: 0,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 39.00,
      images: [
        "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=800&q=80"
      ],
      variants: []
    },
    {
      title: "Recycled Seed Paper Desk Calendar",
      description: "12 month desk planner printed on plantable seed paper pages.",
      price: 499.00,
      discounted_price: 399.00,
      product_type: "direct",
      category: "Stationery & Paper",
      occasion_tags: ["Under ₹500", "Eco-Friendly"],
      delivery_estimate: "2-4 business days",
      shipping_cost: 49.00,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 29.00,
      images: [
        "https://images.unsplash.com/photo-1589829085413-56de8ae18c73?auto=format&fit=crop&w=800&q=80"
      ],
      variants: []
    },
    {
      title: "Handcrafted Wooden Brass Inlay Coasters (Set of 6)",
      description: "Dark Sheesham wood coasters embellished with floral brass wire inlay.",
      price: 899.00,
      discounted_price: 699.00,
      product_type: "direct",
      category: "Home Decor",
      occasion_tags: ["Housewarming"],
      delivery_estimate: "3-4 business days",
      shipping_cost: 0,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 39.00,
      images: [
        "https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=800&q=80"
      ],
      variants: []
    },
    {
      title: "Leather Bound Travel Passport Holder & Luggage Tag",
      description: "Matching leather travel set with embossed compass design.",
      price: 1199.00,
      discounted_price: 949.00,
      product_type: "direct",
      category: "Personalized Gifts",
      occasion_tags: ["Birthday Gifts", "Personalized Gifts"],
      delivery_estimate: "3-5 business days",
      shipping_cost: 0,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 49.00,
      images: [
        "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=800&q=80"
      ],
      variants: []
    },
    {
      title: "Hand-Painted Wooden Elephant Figurine Pair",
      description: "Traditional Rajasthani painted wooden elephant decor pair.",
      price: 799.00,
      discounted_price: 649.00,
      product_type: "direct",
      category: "Home Decor",
      occasion_tags: ["Festive / Rakhi"],
      delivery_estimate: "3-5 business days",
      shipping_cost: 0,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 39.00,
      images: [
        "https://images.unsplash.com/photo-1589829085413-56de8ae18c73?auto=format&fit=crop&w=800&q=80"
      ],
      variants: []
    },
    {
      title: "Handmade Wooden Cooking Utensils Set (5 Pieces)",
      description: "Non-scratch natural neem wood spatulas and ladles.",
      price: 699.00,
      discounted_price: 549.00,
      product_type: "direct",
      category: "Eco-Friendly",
      occasion_tags: ["Eco-Friendly", "Housewarming"],
      delivery_estimate: "3-5 business days",
      shipping_cost: 0,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 29.00,
      images: [
        "https://images.unsplash.com/photo-1589829085413-56de8ae18c73?auto=format&fit=crop&w=800&q=80"
      ],
      variants: []
    },
    {
      title: "Custom Wooden Keepsake Memory Box",
      description: "Large hinged memory crate with personalized name engraving.",
      price: 2199.00,
      discounted_price: 1899.00,
      product_type: "custom",
      personalisation_instructions: "Specify text to engrave on box lid.",
      category: "Personalized Gifts",
      occasion_tags: ["Wedding & Bridal", "Anniversary Gifts"],
      delivery_estimate: "5-7 business days",
      shipping_cost: 0,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 79.00,
      images: [
        "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=800&q=80"
      ],
      variants: []
    },
    {
      title: "Artisanal Handmade Cotton Paper Journal",
      description: "Recycled cotton rag paper bound with natural jute string binding.",
      price: 499.00,
      discounted_price: null,
      product_type: "direct",
      category: "Stationery & Paper",
      occasion_tags: ["Under ₹500", "Eco-Friendly"],
      delivery_estimate: "2-4 business days",
      shipping_cost: 39.00,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 29.00,
      images: [
        "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=800&q=80"
      ],
      variants: []
    },
    {
      title: "Hand-Carved Wooden Key Holder for Wall",
      description: "Traditional key rack with 5 brass hooks and intricate carved lattice.",
      price: 699.00,
      discounted_price: 549.00,
      product_type: "direct",
      category: "Home Decor",
      occasion_tags: ["Housewarming"],
      delivery_estimate: "3-5 business days",
      shipping_cost: 0,
      moq: 1,
      gift_wrap_available: true,
      gift_wrap_price: 39.00,
      images: [
        "https://images.unsplash.com/photo-1589829085413-56de8ae18c73?auto=format&fit=crop&w=800&q=80"
      ],
      variants: []
    }
  ]
};

async function seedDatabase() {
  console.log("🚀 Starting Seller & Product Data Seeding...");

  // 1. Ensure Seller Profiles Exist and Are Updated
  for (const seller of SELLERS) {
    console.log(`Checking seller profile for ${seller.store_name} (${seller.id})...`);
    
    // Upsert profile role & metadata
    await supabase.from('profiles').update({
      role: 'seller',
      onboarding_complete: true
    }).eq('id', seller.id);

    const { error: spError } = await supabase.from('seller_profiles').upsert({
      id: seller.id,
      store_name: seller.store_name,
      store_slug: seller.store_slug,
      city: seller.city,
      state: seller.state,
      specialization_tags: seller.specialization_tags,
      is_verified: seller.is_verified,
      is_bulk_ready: seller.is_bulk_ready,
      kyc_status: seller.kyc_status,
      onboarding_step: 3
    }, { onConflict: 'id' });

    if (spError) {
      console.error(`Error updating seller_profile for ${seller.store_name}:`, spError.message);
    } else {
      console.log(`✓ Seller profile verified for ${seller.store_name}`);
    }
  }

  let totalProductsAdded = 0;
  let totalImagesAdded = 0;
  let totalVariantsAdded = 0;

  // 2. Insert Products for Each Seller
  for (const seller of SELLERS) {
    const productsList = PRODUCTS_BY_SELLER[seller.id] || [];
    console.log(`\n📦 Adding ${productsList.length} products for ${seller.store_name}...`);

    for (const p of productsList) {
      const heroImage = p.images && p.images.length > 0 ? p.images[0] : null;

      // Insert product
      const { data: newProduct, error: prodError } = await supabase
        .from('products')
        .insert({
          seller_id: seller.id,
          title: p.title,
          description: p.description,
          price: p.price,
          discounted_price: p.discounted_price || null,
          product_type: p.product_type || 'direct',
          category: p.category,
          occasion_tags: p.occasion_tags || [],
          video_url: p.video_url || null,
          thumbnail_url: heroImage,
          delivery_estimate: p.delivery_estimate || '3-5 business days',
          shipping_cost: p.shipping_cost || 0,
          moq: p.moq || 1,
          gift_wrap_available: p.gift_wrap_available ?? true,
          gift_wrap_price: p.gift_wrap_price || null,
          personalisation_instructions: p.personalisation_instructions || null,
          accepts_branding: p.accepts_branding ?? false,
          is_corporate: p.is_corporate ?? false,
          corporate_category: p.corporate_category || null,
          is_published: true,
          is_archived: false
        })
        .select()
        .single();

      if (prodError || !newProduct) {
        console.error(`Failed to insert product "${p.title}":`, prodError?.message);
        continue;
      }

      totalProductsAdded++;

      // Insert Images
      if (p.images && p.images.length > 0) {
        const imageInserts = p.images.map((url, idx) => ({
          product_id: newProduct.id,
          image_url: url,
          sort_order: idx
        }));
        const { error: imgError } = await supabase.from('product_images').insert(imageInserts);
        if (!imgError) totalImagesAdded += imageInserts.length;
      }

      // Insert Variants
      if (p.variants && p.variants.length > 0) {
        const variantInserts = p.variants.map((v, idx) => ({
          product_id: newProduct.id,
          variant_type: v.type,
          variant_name: v.name,
          price_modifier: v.price_modifier || 0,
          stock_status: 'in_stock',
          sort_order: idx
        }));
        const { error: varError } = await supabase.from('product_variants').insert(variantInserts);
        if (!varError) totalVariantsAdded += variantInserts.length;
      }
    }
  }

  console.log("\n=============================================");
  console.log("🎉 SEEDING COMPLETE!");
  console.log(`Total Products Added: ${totalProductsAdded}`);
  console.log(`Total Product Images Added: ${totalImagesAdded}`);
  console.log(`Total Product Variants Added: ${totalVariantsAdded}`);
  console.log("=============================================\n");
}

seedDatabase().catch(err => {
  console.error("Fatal error during seeding:", err);
});
