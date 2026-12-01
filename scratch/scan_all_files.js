const fs = require('fs');
const path = require('path');

console.log("Scanning .git/lost-found, scratch, and temporary files for product records...");

function scanFile(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    if (content.includes('seller_id') && (content.includes('title') || content.includes('products'))) {
      if (content.includes('90cd6eb7-7f47-41c5-af44-5a6558d3e6eb') && !filePath.includes('seed_seller_products.js')) {
        console.log(`\nPotential product record match in: ${filePath}`);
        console.log(content.substring(0, 500));
      }
    }
  } catch (e) {}
}

function scanDir(dir) {
  if (!fs.existsSync(dir)) return;
  const files = fs.readdirSync(dir);
  for (const f of files) {
    const full = path.join(dir, f);
    try {
      const stat = fs.statSync(full);
      if (stat.isDirectory() && f !== 'node_modules') {
        scanDir(full);
      } else if (stat.isFile()) {
        scanFile(full);
      }
    } catch(e) {}
  }
}

scanDir(path.join(__dirname, '../.git/lost-found'));
scanDir(__dirname);
scanDir(path.join(__dirname, '../supabase'));
