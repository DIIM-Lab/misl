const fs=require('fs'),path=require('path');
const root=process.cwd(), excluded=new Set(['.git','.idea','.claude','tmp']);
function walk(d){return fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>{if(excluded.has(e.name))return [];let p=path.join(d,e.name);return e.isDirectory()?walk(p):[p]})}
const files=walk(root), texts=files.filter(f=>/\.(html|css|js|json|xml|txt|md)$/i.test(f));
const refs=new Set(), external=new Set(), broken=[];
for(const f of texts){let s;try{s=fs.readFileSync(f,'utf8')}catch(e){console.log('READ ERROR',path.relative(root,f),e.message);continue}
  const patterns=[/(?:href|src|poster)\s*=\s*["']([^"']+)["']/gi,/url\(\s*["']?([^)'"\s]+)["']?\s*\)/gi];
  for(const pat of patterns) for(const m of s.matchAll(pat)){let u=m[1].trim(); if(/^(https?:)?\/\//i.test(u)){if(u.startsWith('http'))external.add(u);continue} if(!u||/^(#|mailto:|tel:|data:|javascript:|\$|\{)/i.test(u)||u.includes('${')||u.includes('<'))continue;
    u=u.split(/[?#]/)[0];if(!u)continue;let p=decodeURIComponent(u.startsWith('/')?path.join(root,u):path.resolve(path.dirname(f),u));if(fs.existsSync(p)&&fs.statSync(p).isDirectory())p=path.join(p,'index.html'); if(!fs.existsSync(p)) broken.push(`${path.relative(root,f)}: ${m[1]}`);else refs.add(path.normalize(p));
  }
  for(const a of files.filter(x=>/\.(png|jpe?g|svg|webp|gif|pdf|css|js|json)$/i.test(x))) {const base=path.basename(a);if(base.length>3 && s.includes(base))refs.add(path.normalize(a))}
}
console.log('BROKEN LOCAL',JSON.stringify(broken,null,2));
console.log('POSSIBLY UNUSED',JSON.stringify(files.filter(f=>/\.(png|jpe?g|svg|webp|gif|pdf|css|js|json)$/i.test(f)&&!refs.has(path.normalize(f))).map(f=>path.relative(root,f)),null,2));
fs.writeFileSync('tmp/audit_external_urls.json',JSON.stringify([...external].sort(),null,2));console.log('EXTERNAL COUNT',external.size);
