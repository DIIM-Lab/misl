const fs=require('fs');
const file='research/index.html';
let html=fs.readFileSync(file,'utf8');
for(const [oldUrl,newUrl] of [
 ['https://www.sshrc-crsh.gc.ca/funding-financement/programs-programmes/nfrf-fnfr-eng.aspx','https://sshrc-crsh.canada.ca/funding-financement/nfrf-fnfr/index-eng.aspx'],
 ['https://www.ontario.ca/page/ministry-agriculture-food-rural-affairs','https://www.ontario.ca/page/ministry-agriculture-food-and-agribusiness']
]) { if(!html.includes(oldUrl))throw Error('Missing expected link'); html=html.replaceAll(oldUrl,newUrl); }
html=html.replace('Ontario Ministry of Agriculture, Food & Rural Affairs (OMAFA)','Ontario Ministry of Agriculture, Food and Agribusiness (OMAFA)');
fs.writeFileSync(file,html);
const pages=['','research/','technologies/','research/smart-manufacturing/','research/personalized-design/','research/precision-agriculture/','research/green-energy/','team/','publications/','opening/','teaching/'];
const urls=pages.map(p=>{if(!fs.existsSync(p+'index.html'))throw Error('Missing page '+p);return `  <url>\n    <loc>https://mislab.ca/${p}</loc>\n  </url>`;});
fs.writeFileSync('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+urls.join('\n')+'\n</urlset>\n');
