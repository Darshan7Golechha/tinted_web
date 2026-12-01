const fs = require('fs');
const path = require('path');

const blobsFile = path.join(__dirname, 'blobs.txt');
if (fs.existsSync(blobsFile)) {
  const content = fs.readFileSync(blobsFile, 'utf8');
  console.log(`blobs.txt size: ${content.length} characters`);
  const lines = content.split('\n');
  lines.forEach((l, idx) => {
    if (/title|price|product|pottery|clay|handcraft|leather|candle|scarf|decor|mug|plate|bowl/i.test(l)) {
      console.log(`Line ${idx+1}: ${l.substring(0, 250)}`);
    }
  });
} else {
  console.log("blobs.txt does not exist.");
}
