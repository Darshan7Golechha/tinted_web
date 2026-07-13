const fs = require('fs');
const path = require('path');
const dir = '.git/lost-found/other';
if (!fs.existsSync(dir)) {
  console.log("No lost-found dir");
  process.exit(1);
}
const blobs = fs.readdirSync(dir);
const patterns = ['checkout.js', 'isCorporateOrder', 'recharts', 'razorpay', 'CheckoutClientPage'];
blobs.forEach(b => {
  const content = fs.readFileSync(path.join(dir, b), 'utf8');
  patterns.forEach(pat => {
    if (content.includes(pat)) {
      console.log(`Blob ${b} matches "${pat}":`);
      console.log(content.substring(0, 500));
      console.log('====================================');
    }
  });
});
