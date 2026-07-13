const fs = require('fs');
const path = require('path');

const lostFoundDir = path.join(__dirname, '../.git/lost-found/other');
if (!fs.existsSync(lostFoundDir)) {
  console.log("No lost-found/other directory found!");
  process.exit(1);
}

const blobs = fs.readdirSync(lostFoundDir);
console.log(`Found ${blobs.length} dangling blobs. Scanning...`);

const targets = [
  { name: 'CheckoutClientPage.tsx', patterns: ['CheckoutClientPage', 'razorpay'] },
  { name: 'layout.tsx (discovery)', patterns: ['DiscoveryLayout', 'checkout.js'] },
  { name: 'SellerOrdersClient.tsx', patterns: ['SellerOrdersClient', 'isCorporateOrder'] },
  { name: 'orders/page.tsx (dashboard)', patterns: ['SellerOrdersDashboardPage', 'isCorporateOrder'] },
  { name: 'orders/page.tsx (buyer)', patterns: ['BuyerOrdersClient', 'orders/page.tsx'] },
  { name: 'orders/[id]/page.tsx (buyer)', patterns: ['OrderDetailClient'] },
  { name: 'BuyerOrdersClient.tsx', patterns: ['BuyerOrdersClient'] },
  { name: 'OrderDetailClient.tsx', patterns: ['OrderDetailClient'] },
  { name: 'StorefrontTabs.tsx', patterns: ['StorefrontTabs'] },
  { name: 'AddToCartSection.tsx', patterns: ['AddToCartSection'] },
  { name: 'AddToCart.ts (use-case)', patterns: ['AddToCart', 'use-case'] },
  { name: 'PlaceOrder.ts (use-case)', patterns: ['PlaceOrder', 'use-case'] },
  { name: 'UpdateOrderStatus.ts (use-case)', patterns: ['UpdateOrderStatus'] }
];

for (const blob of blobs) {
  const blobPath = path.join(lostFoundDir, blob);
  const content = fs.readFileSync(blobPath, 'utf8');
  
  // Print first 100 chars to identify
  const snippet = content.substring(0, 150).replace(/\n/g, ' ');
  console.log(`Blob ${blob.substring(0, 8)}: ${snippet}`);
  
  // Try to match targets
  for (const target of targets) {
    if (target.patterns.every(p => content.includes(p))) {
      console.log(`====== MATCH FOUND FOR ${target.name} (Blob: ${blob}) ======`);
      // Save it to a temporary recovery folder
      const recoveryDir = path.join(__dirname, 'recovered');
      if (!fs.existsSync(recoveryDir)) fs.mkdirSync(recoveryDir);
      fs.writeFileSync(path.join(recoveryDir, target.name.replace(/\//g, '_')), content);
    }
  }
}
