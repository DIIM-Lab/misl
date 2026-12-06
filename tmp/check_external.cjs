const fs = require('fs');
const urls = JSON.parse(fs.readFileSync('tmp/audit_external_urls.json','utf8'));
let index = 0; const results=[];
async function worker(){while(index<urls.length){const url=urls[index++];try{let response=await fetch(url,{method:'HEAD',redirect:'follow',signal:AbortSignal.timeout(12000)}); if([403,405,429].includes(response.status)) response=await fetch(url,{redirect:'follow',signal:AbortSignal.timeout(12000)}); results.push({url,status:response.status,final:response.url})}catch(e){results.push({url,error:e.cause?.code||e.message})}}}
(async()=>{await Promise.all(Array.from({length:12},worker));fs.writeFileSync('tmp/audit_external_results.json',JSON.stringify(results,null,2));console.log(JSON.stringify(results.filter(x=>x.error||x.status>=400),null,2));})();
