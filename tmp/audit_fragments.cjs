const fs=require('fs'),path=require('path');
const dirs=['.','research','research/smart-manufacturing','research/personalized-design','research/precision-agriculture','research/green-energy','technologies','team','publications','opening','teaching','admin'];
let bad=[];
for(const dir of dirs){const f=path.join(dir,'index.html'),s=fs.readFileSync(f,'utf8').replace(/<script\b[\s\S]*?<\/script>/gi,'');for(const m of s.matchAll(/href=["']([^"']*#[^"']+)["']/gi)){const [p,hash]=m[1].split('#');if(!hash||/^https?:/i.test(p))continue;let target=p?path.resolve(dir,p):path.resolve(f);if(fs.existsSync(target)&&fs.statSync(target).isDirectory())target=path.join(target,'index.html');if(!fs.existsSync(target))continue;const dest=fs.readFileSync(target,'utf8');if(!new RegExp(`\\b(?:id|name)=["']${hash.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}["']`).test(dest))bad.push(`${f}: ${m[1]}`)}}
const gallery=fs.readFileSync('opening/index.html','utf8');for(const m of gallery.matchAll(/\{ file: '([^']+)'/g)){const b=m[1].replace(/\.[^.]+$/,'.webp');for(const d of ['images/opening/optimized/','images/opening/optimized/thumbs/'])if(!fs.existsSync(d+b))bad.push(d+b)}
for(const f of ['data/home.json','data/team.json','data/opening.json'])JSON.parse(fs.readFileSync(f,'utf8'));
console.log('Missing fragments and gallery assets:',JSON.stringify(bad));
