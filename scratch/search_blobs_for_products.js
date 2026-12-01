const fs = require('fs');
const path = require('path');

function searchInDir(dir, pattern) {
  if (!fs.existsSync(dir)) return;
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    try {
      const stat = fs.statSync(fullPath);
      if (stat.isDirectory() && !file.startsWith('.') && file !== 'node_modules') {
        searchInDir(fullPath, pattern);
      } else if (stat.isFile() && (file.endsWith('.jsonl') || file.endsWith('.txt') || file.endsWith('.json') || file.endsWith('.sql') || file.endsWith('.js'))) {
        const content = fs.readFileSync(fullPath, 'utf8');
        if (pattern.test(content)) {
          console.log(`Found match in file: ${fullPath}`);
          const lines = content.split('\n');
          lines.forEach((line, idx) => {
            if (pattern.test(line)) {
              console.log(`  Line ${idx+1}: ${line.substring(0, 300)}`);
            }
          });
        }
      }
    } catch (e) {}
  }
}

console.log("Searching past conversation logs and app data for original product details...");
const appDataDir = '/Users/mac/.gemini/antigravity-ide';
searchInDir(appDataDir, /"title"|"price"|insert into.*products/i);
