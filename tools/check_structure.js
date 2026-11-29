const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..'), errors = [];
let checked = 0;
function walk(dir) { return fs.readdirSync(dir, {withFileTypes:true}).flatMap(e => e.isDirectory() ? walk(path.join(dir,e.name)) : [path.join(dir,e.name)]); }
function exists(target, suffixes=['']) { return suffixes.some(suffix => fs.existsSync(target+suffix)); }
function check(from, value, base, suffixes=['']) {
  if (/^(?:https?:|data:|#|node:|plugin:)/.test(value) || value.includes('${')) return;
  const relative = value.split(/[?#]/)[0]; if (!relative) return;
  const target = value.startsWith('/') ? path.join(root,relative.slice(1)) : path.resolve(base,relative);
  checked++; if (!exists(target,suffixes)) errors.push(`${path.relative(root,from)} -> ${value}`);
}
const sourceFiles = [...walk(path.join(root,'src')), ...walk(path.join(root,'tools')), ...walk(path.join(root,'tests'))].filter(p=>p.endsWith('.js'));
for (const file of sourceFiles) {
  const text = fs.readFileSync(file,'utf8');
  for (const match of text.matchAll(/(?:require\(|import\(|from\s+)["']([^"']+)["']/g)) {
    if (match[1].startsWith('.') || match[1].startsWith('/')) check(file,match[1],path.dirname(file),['','.js','.json']);
  }
  for (const match of text.matchAll(/fetch\(["']([^"']+)["']/g)) check(file,match[1],root);
}
for (const name of ['index.html','city.html','compare.html','ml.html']) {
  const file=path.join(root,name), text=fs.readFileSync(file,'utf8');
  for (const match of text.matchAll(/(?:src|href)=["']([^"']+)["']/g)) check(file,match[1],root);
  for (const match of text.matchAll(/"three"\s*:\s*"([^"]+)"/g)) check(file,match[1],root);
}
for (const file of [path.join(root,'README.md'), ...walk(path.join(root,'docs')), path.join(root,'datasets','README.md')].filter(p=>p.endsWith('.md'))) {
  const text=fs.readFileSync(file,'utf8');
  if ((text.match(/```/g)||[]).length%2) errors.push(`Unbalanced code fence: ${path.relative(root,file)}`);
  for (const match of text.matchAll(/\]\(([^)]+)\)/g)) check(file,match[1],path.dirname(file));
}
if(errors.length) { console.error(errors.join('\n')); process.exitCode=1; }
else console.log(`PASS: ${checked} local links/imports; Markdown fences balanced.`);
