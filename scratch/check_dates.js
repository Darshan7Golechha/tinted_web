const fs = require('fs');
const path = require('path');

const targetTime = new Date('2026-07-01T23:59:00+05:30').getTime();
const projectDir = path.join(__dirname, '..');

function walk(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  list.forEach(file => {
    if (file === 'node_modules' || file === '.next' || file === '.git') return;
    const fullPath = path.join(dir, file);
    const stat = fs.statSync(fullPath);
    if (stat.isDirectory()) {
      results = results.concat(walk(fullPath));
    } else {
      if (stat.mtimeMs > targetTime) {
        results.push({ path: path.relative(projectDir, fullPath), mtime: new Date(stat.mtimeMs) });
      }
    }
  });
  return results;
}

const modifiedFiles = walk(projectDir);
console.log(`Found ${modifiedFiles.length} files modified after July 1, 2026 at 11:59 PM:`);
modifiedFiles.forEach(f => {
  console.log(`- ${f.path} (Modified: ${f.mtime.toISOString()})`);
});
