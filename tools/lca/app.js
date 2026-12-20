"use strict";

const el = id => document.getElementById(id);
const set = (id, value) => {el(id).textContent = value;};
const fmt = (n, digits=2) => n.toLocaleString("en-CA", {minimumFractionDigits:digits, maximumFractionDigits:digits});
const grams = n => (n > 0 && n < .005 ? "<0.01" : fmt(n)) + " g";
const impact = n => fmt(n) + " g CO₂e";
const locations = {ON:"Ontario", QC:"Québec"};
const publicPage = document.documentElement.dataset.edition==="community" ||
  !["127.0.0.1","localhost"].includes(location.hostname);
const viewer = new PartView(el("view"));
let cfg, file, result, selected;
let polymer="PLA", region="ON", loading=false, dirty=false, recipe="R09";
let searchResult;
const fields = {layer_mm:"Layer height (mm)",infill_pct:"Infill (%)",speed_mm_s:"Speed (mm/s)",wall_count:"Walls"};
const fieldKeys = Object.keys(fields);
const valuesOf = row => Object.fromEntries(fieldKeys.map(k=>[k,row[k]]));
const profile = r => [r.layer_mm+" mm",r.infill_pct+"%",r.speed_mm_s+" mm/s",r.wall_count+" walls"].join(" · ");
const number = n => n==null ? "—" : n===0 ? "0" : Math.abs(n)<.001 || Math.abs(n)>=1000 ?
  n.toExponential(3).replace("e-","e−") : Number(n.toPrecision(4)).toString();

function textNode(tag, value){
  const node = document.createElement(tag);
  node.textContent = value;
  return node;
}
function lock(on){
  loading=on;
  for(const id of ["pose","export","impactExport","runSearch","saveRanks","saveSearch"]) el(id).disabled = on || !result || dirty;
  for(const id of ["recipe","params","undo","apply"]) el(id).disabled = on || !result;
  for(const id of ["open","samples"]) el(id).disabled = on || !cfg || dirty;
  for(const b of document.querySelectorAll(".workflow button,.switch button,.zoom button,#search input,#search select,#clearLimits,#ranks button,#editBuild"))
    b.disabled=on || !result || (dirty && !!b.closest("#material,#region,#ranks"));
  if(!el("serviceStatus").hidden) el("tab-about").disabled=false;
  el("busy").hidden=!on;
  el("options").hidden=true;
  el("export").setAttribute("aria-expanded","false");
  document.querySelector(".workspace").setAttribute("aria-busy",String(on));
  el("optimization").setAttribute("aria-busy",String(on));
}
function showError(message){
  const sentence = /[.?!]$/.test(message) ? message : message+".";
  set("error", sentence + (file ? " The displayed estimate is still for " + file.name + " (" + result.orientation + ")." : ""));
  el("error").hidden=false;
}
function active(id, value){
  for(const b of el(id).querySelectorAll("button")) b.setAttribute("aria-pressed",String(b.value===value));
}
function render(){
  if (!result) return;
  const r = selected;
  discardEdit();
  invalidateSearch();
  const g = result.geometry;
  const other = region==="ON" ? "QC":"ON";
  const total = r[region+"_total_gCO2e"];
  const portion = r.filament_gCO2e / total * 100;
  const mins = Math.round(r.time_s/60);
  active("region",region);
  active("material",polymer);
  set("filename",file.name);
  el("filename").title=file.name;
  el("sample-tag").hidden=!file.example;
  set("size",[g.x_mm,g.y_mm,g.z_mm].map(v=>+v.toFixed(2)).join(" × ")+" mm");
  set("volume",fmt(g.volume_cm3)+" cm³");
  set("area",fmt(g.area_cm2)+" cm²");
  set("total",fmt(total));
  set("summary",locations[region]+"  ·  "+polymer+"  ·  "+(r.recipe==="custom"?"Custom":r.recipe)+"  ·  "+cfg.poses[r.pose]);
  el("share").style.width=portion+"%";
  set("materialPct",fmt(portion,1)+"%");
  set("electricPct",fmt(100-portion,1)+"%");
  set("materialCo2",impact(r.filament_gCO2e));
  set("electricCo2",impact(r[region+"_print_gCO2e"]));
  set("secondLabel","Same print in "+locations[other]);
  set("secondValue",impact(r[other+"_total_gCO2e"]));
  set("totalMass",grams(r.filament_g));
  set("partMass",grams(r.part_g));
  set("supportMass",grams(r.support_g));
  set("time",mins>=60 ? Math.floor(mins/60)+" h "+(mins%60)+" min" : mins<1 ? "<1 min": mins+" min");
  set("power",fmt(r.print_kWh,4)+" kWh");
  el("warning").hidden = !r.warnings;
  set("warningText",r.warnings);
  renderBaseline(r);
  renderImpacts(r);
  set("fixed",polymer+" · "+locations[region]);
  el("otherGoals").disabled = polymer==="PETG";
  if(polymer==="PETG" && categoryFor(el("objective").value)) el("objective").value="carbon";
  showGoal();
  const inputs = [
    ["Filament density",fmt(r.density_g_cm3)+" g/cm³"],
    ["Spooled filament",fmt(r.filament_kgCO2e_per_kg,4)+" kg CO₂e/kg"],
    ["Mean printer power",r.mean_W+" W"],
    [locations[region]+" grid",fmt(r[region+"_grid_gCO2e_per_kWh"],3)+" g CO₂e/kWh"],
  ];
  el("factorValues").replaceChildren(...inputs.map(([label,value])=>{
    const div = document.createElement("div");
    div.append(textNode("dt",label),textNode("dd",value));
    return div;
  }),textNode("p",result.basis[polymer]));
  set("printnote",(cfg.edition || "AI4LCA Research")+" v"+cfg.version+"   |   "+file.name+"   |   "+cfg.poses[r.pose]+"   |   "+polymer+"   |   "+recipe+"   |   "+profile(r)+
    "\n"+inputs.map(pair=>pair.join(" ")).join("    ·    ")+"\n"+result.basis[polymer]+"  "+result.exclusions+
    "\n"+result.generated_utc+"   ·   STL "+result.sha256.slice(0,16)+"   ·   Model "+result.model_sha256.slice(0,16));
}
// Only the private desktop launcher uses the loopback Python service.
async function request(path,options={}){
  let response;
  try{
    response=await fetch(publicPage ? path : "/api/"+path,
      {...options,redirect:"error",credentials:"omit",referrerPolicy:"no-referrer"});
  }catch{
    throw Error(publicPage ? "The application files could not load. Check your connection and reload." :
      "The local service is unavailable. Relaunch AI4LCA and reopen its local address.");
  }
  if(!response.ok){
    const body=await response.json().catch(()=>({}));
    throw Error(body.error || "AI4LCA could not load this resource.");
  }
  return response;
}

let engine, sequence=0, cachedFile, cachedPose;
async function requestReport(endpoint,part,settings){
  if(!publicPage){
    const query=new URLSearchParams({...settings,filename:part.name});
    return (await request(endpoint+"?"+query,{method:"POST",
      headers:{"Content-Type":"application/octet-stream"},body:part.data})).json();
  }

  // The UI permits one active calculation. Reuse the worker and measurements
  // across recipe changes, but invalidate both after a failed run.
  engine ??= new Worker("community-worker.js");
  const data=cachedFile===part && cachedPose===settings.pose ? null : part.data.slice(0);
  const id=++sequence;
  if(!part.localId) part.localId=id;
  try{
    const report=await new Promise((resolve,reject)=>{
      engine.onmessage=({data:message})=>{
        if(message.id!==id) return;
        if(message.error) reject(Error(message.error));
        else resolve(message.report);
      };
      engine.onerror=()=>reject(Error("The browser calculation failed. Reload and try a smaller STL."));
      engine.postMessage({id,cfg,fileId:part.localId,filename:part.name,data,settings,
        optimize:endpoint==="optimize"},data ? [data] : []);
    });
    cachedFile=part;
    cachedPose=settings.pose;
    return report;
  }catch(error){
    engine.terminate();
    engine=cachedFile=cachedPose=undefined;
    throw error;
  }finally{
    if(engine) engine.onmessage=engine.onerror=null;
  }
}

// Keep the applied build until the result confirms the requested selection.
async function loadPart(source,pose="as_is",{material=polymer,recipe:id=recipe,settings,initial=false}={}){
  if(loading || !cfg) return;
  lock(true);
  el("error").hidden=true;
  set("busy",nextMessage(source,pose));
  try{
    let next=source;
    if(source instanceof File){
      if(!source.name.toLowerCase().endsWith(".stl")) throw Error("Choose a binary or ASCII STL file.");
      if(source.size>cfg.max_bytes) throw Error("The file exceeds 12 MiB. Simplify the mesh and try again.");
      if(!source.size) throw Error("The selected STL is empty.");
      next={name:source.name, data:await source.arrayBuffer()};
    }else if(source.id){
      const res=await request(publicPage ? "examples/"+encodeURIComponent(source.filename) : "samples/"+encodeURIComponent(source.id));
      next={name:source.filename, data:await res.arrayBuffer(), example:true};
    }
    const custom=id==="custom" ? (settings ?? valuesOf(selected)) : null;
    const report=await requestReport("predict",next,{pose,material,recipe:id,...custom});
    if(report.model_sha256!==cfg.model_sha256 || report.version!==cfg.version)
      throw Error("Model changed. Refresh the page.");
    const row=report.rows?.[0];
    if(!row || report.rows.length!==1 || report.pose!==pose || row.pose!==pose ||
       row.polymer!==material || row.recipe!==id ||
       fieldKeys.some((k,i)=>row[k] !== (custom ? custom[k] : cfg.recipes[id][i])))
      throw Error("The estimate does not match the selected build. Please try again.");
    try {
      if(next!==file) viewer.load(next.data,pose);
      else if(pose!==result.pose) viewer.orient(pose);
    } catch(error) {
      if(file) viewer.load(file.data,result.pose);
      throw error;
    }
    // Leave readers on About when the first example finishes in the background.
    if(next!==file && (!initial || el("about").hidden)) switchTab("assessment");
    file=next;
    result=report;
    selected=row;
    polymer=row.polymer;
    recipe=row.recipe;
    render();
    return true;
  }catch(e){
    el("recipe").value=dirty ? "custom" : recipe;
    showError(e.message);
    if(!result) set("filename","Load a closed STL in mm");
  }finally{
    el("pose").value=result?.pose || "as_is";
    lock(false);
  }
}

function nextMessage(source,pose){
  return source===file && result?.pose===pose ? "Updating estimate…" : "Evaluating geometry…";
}
function setupRequestForm(){
  const form=el("proRequest"), org=el("requestOrg"), goal=el("requestGoal"), parts=el("requestParts");
  const email=el("requestEmail"), recipient=el("requestRecipient"), subject="AI4LCA Professional request";
  const fullName=el("requestName"), role=el("requestRole"), purpose=el("requestPurpose");
  const demo=el("requestDemo"), batch=el("requestBatch");
  const send=el("sendRequest"), copy=el("copyRequest");
  const result=el("requestResult"), manual=el("requestText");
  function status(text,showAddress=false,error=false){
    set("requestStatus",text);
    recipient.hidden=!showAddress;
    result.toggleAttribute("data-error",error);
    result.hidden=false;
  }
  function validate(){
    el("requestPartsField").hidden=parts.disabled=!batch.checked;
    parts.required=batch.checked;
    el("requestOptional").hidden=goal.required=purpose.value==="Other";
    fullName.setCustomValidity(fullName.value && !fullName.value.trim() ? "Enter your name." : "");
    org.setCustomValidity(org.value && !org.value.trim() ? "Enter your organization." : "");
    goal.setCustomValidity(goal.required && !goal.value.trim() ? "Describe the purpose of your request." : "");
    parts.setCustomValidity(batch.checked && parts.value && !Number.isSafeInteger(parts.valueAsNumber)
      ? "Enter a whole number of parts." : "");
  }
  validate();
  form.oninput=()=>{
    result.hidden=manual.hidden=true;
    manual.value="";
    validate();
  };
  form.onsubmit=async event=>{
    event.preventDefault();
    if(send.disabled) return;
    validate();
    if(!form.reportValidity()) return;
    // Explicit list excludes the loaded mesh, settings, predictions and page URL parameters.
    const details={requestType:batch.checked ? batch.value : demo.value,
      name:fullName.value.trim(),email:email.value.trim(),organization:org.value.trim(),
      purpose:purpose.value};
    if(role.value) details.role=role.value;
    if(batch.checked) details.parts=String(parts.valueAsNumber);
    if(goal.value.trim()) details.goal=goal.value.trim();
    manual.hidden=true;
    if(event.submitter===copy){
      const labels={requestType:"Request",name:"Full name",email:"Email",organization:"Organization",
        role:"Role",purpose:"Purpose",parts:"Approximate number of parts",goal:"Project details"};
      const message=["Subject: "+subject,"","Hello MIS Lab,","",
        ...Object.entries(details).map(([key,value])=>labels[key]+": "+value.replace(/\r?\n/g,"\r\n"))].join("\r\n");
      try{
        await navigator.clipboard.writeText(message);
        status("Request copied. Paste it into an email to",true);
      }catch{
        status("Copy the text below and email it to",true);
        manual.value=message;
        manual.hidden=false;
        manual.focus();
        manual.select();
      }
      return;
    }
    if(el("requestWebsite").value){
      status("Request not sent. Copy the request and email it to",true,true);
      return;
    }
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),20000);
    const controls=[demo,batch,fullName,email,org,role,purpose,parts,goal,send,copy];
    for(const control of controls) control.disabled=true;
    set("sendLabel","Submitting…");
    status("Submitting your request…");
    try{
      const response=await fetch("https://formsubmit.co/ajax/"+recipient.textContent,{
        method:"POST",credentials:"omit",referrerPolicy:"origin",redirect:"error",
        headers:{Accept:"application/json"},signal:controller.signal,
        body:new URLSearchParams({...details,_subject:subject,_url:"https://mislab.ca/tools/lca/",_honey:""})
      });
      // Inactive addresses and other rejections can return HTTP 200 with success "false".
      const reply=response.ok ? await response.json() : null;
      if(reply?.success!==true && reply?.success!=="true") throw Error("Submission unconfirmed");
      form.reset();
      status("Request submitted. MIS Lab will use your email address to follow up.");
    }catch{
      status("We couldn’t confirm submission. Try again or copy the request and email it to",true,true);
    }finally{
      clearTimeout(timer);
      for(const control of controls) control.disabled=false;
      validate();
      set("sendLabel","Submit request");
      if(!el("about").hidden) result.scrollIntoView({block:"nearest"});
    }
  };
}
function setupProfessional(){
  const card=el("professional");
  card.hidden=false;
  setupRequestForm();
  let previousTab="assessment";
  function followLink(event){
    if(location.hash==="#professional"){
      previousTab=el("optimization").hidden ? "assessment" : "optimization";
      switchTab("about");
      card.focus({preventScroll:true});
      card.scrollIntoView({block:"start"});
    }else if(event && new URL(event.oldURL).hash==="#professional"){
      switchTab(previousTab);
    }
  }
  window.addEventListener("hashchange",followLink);
  followLink();
}
function setupPrivacy(){
  if(publicPage){
    setupProfessional();
    const notice=el("localNote").textContent;
    el("uploadNotice").hidden=!el("about").hidden;
    el("dropNotice").hidden=false;
    el("open").setAttribute("aria-describedby","localNote");
    set("dropNotice",notice);
    set("processingNote","Geometry, prediction and recipe search run in this browser. Your STL, its name, print settings and results stay on this device. The page attempts to count only the type of report you export. No registration is required. If you submit a Professional request, FormSubmit forwards your contact and project details to MIS Lab and retains the submission for 30 days.");
  }else{
    set("methodEstimate","The research edition uses advanced AI models to refine estimates of part volume, support volume and motion time.");
    el("communityValidation").hidden=true;
    el("dataLicence").hidden=true;
    set("processingTitle","Local processing");
    set("processingNote","Your STL stays on this computer. AI4LCA removes temporary mesh files after processing.");
  }
}
function download(name,mime,data){
    const a=document.createElement("a");
    a.href=URL.createObjectURL(new Blob([data],{type:mime}));
    a.download=name;
    document.body.appendChild(a);
    a.click(); a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href),3000);
}
function exportFile(kind){
  if(loading || dirty || !selected) return;
  saveReport(kind);
  if(publicPage) window.countMISLExport?.("ai4lca",{
    print:"print",csv:"csv",json:"json",lciaCsv:"impacts-csv",
    saveRanks:"optimization-csv",saveSearch:"optimization-json"
  }[kind]);
}
function saveReport(kind){
  const stem = file.name.slice(0,-4).replace(/[^a-z0-9._-]+/gi,"_");
  const filename = stem+"_"+result.pose+"_"+polymer+"_"+recipe;
  if(kind==="print"){ window.print(); return; }
  if(kind==="json"){
    const report={...result,display_region:region};
    download(filename+".json","application/json",JSON.stringify(report,null,2));
    return;
  }
  if(kind==="saveSearch"){
    download(filename+"_search.json","application/json",JSON.stringify(searchResult,null,2));
    return;
  }
  let rows=[selected];
  if(kind==="lciaCsv") rows=impactExportRows();
  if(kind==="saveRanks"){
    const opt=searchResult.optimization;
    rows=[{...opt.baseline,rank:"baseline",pareto:null},...searchResult.rows].map(row=>
      ({region:opt.region,objective:opt.objective,...row}));
  }
  const name=filename+({lciaCsv:"_"+region+"_impacts",saveRanks:"_shortlist"}[kind]||"");
  saveCsv(name,rows);
}
function saveCsv(name,rows){
  const keys=Object.keys(rows[0]);
  const escape=value=>{
    if(value==null) return "";
    if(typeof value==="number") return String(value);
    const s=String(value);
    return '"' + (/^\s*[=+\-@＝＋－＠]/.test(s) ? "'" : "") + s.replaceAll('"','""') + '"';
  };
  const csv=[keys.join(","),...rows.map(r=>keys.map(k=>escape(r[k])).join(","))].join("\r\n");
  download(name+".csv","text/csv;charset=utf-8","\ufeff"+csv+"\r\n");
}
function menu(open){
  el("options").hidden=!open;
  el("export").setAttribute("aria-expanded",String(open));
}
el("export").onclick=()=>menu(el("options").hidden);
el("options").onclick=e=>{
  const b=e.target.closest("button");
  if(b && selected && !loading){ menu(false); exportFile(b.id); }
};
document.addEventListener("click", e=>{if(!e.target.closest(".export")) menu(false);});
document.addEventListener("keydown", e=>{
  if(e.key==="Escape" && !el("options").hidden){menu(false);el("export").focus();}
});
el("open").onclick=()=>el("file").click();
el("file").onchange=e=>{const f=e.target.files[0]; if(f) loadPart(f); e.target.value="";};
el("samples").onchange=e=>{
  const sample=cfg.samples.find(x=>x.id===e.target.value);
  e.target.value="";
  if(sample) loadPart(sample);
};
el("pose").onchange=()=>loadPart(file,el("pose").value);
el("recipe").onchange=()=>{
  if(el("recipe").value==="custom"){
    edit();
    el("layer_mm").focus();
  }else{
    loadPart(file,result.pose,{recipe:el("recipe").value});
  }
};
for(const b of el("material").children) b.onclick=()=>{
  if(b.value!==polymer) loadPart(file,result.pose,{material:b.value});
};
for(const b of el("region").children) b.onclick=()=>{region=b.value;render();};
for(const b of document.querySelectorAll("[data-zoom]")) b.onclick=()=>viewer.zoom(+b.dataset.zoom);
el("reset").onclick=()=>viewer.reset();
document.addEventListener("dragover",e=>{
  if(!el("about").hidden && !e.dataTransfer.types.includes("Files")) return;
  e.preventDefault();
  if(el("about").hidden && cfg && !loading && !dirty && e.dataTransfer.types.includes("Files")) el("drop").hidden=false;
});
document.addEventListener("dragleave",e=>{if(!e.relatedTarget) el("drop").hidden=true;});
document.addEventListener("drop",e=>{
  if(!el("about").hidden && !e.dataTransfer.types.includes("Files")) return;
  e.preventDefault();el("drop").hidden=true;
  if(!el("about").hidden || !cfg || loading || dirty) return;
  const files=e.dataTransfer.files;
  if(files.length===1) loadPart(files[0]); else showError("Drop one STL at a time.");
});

async function configuration(){
  const response=await request(publicPage ? "community.json" : "config");
  if(!publicPage) return response.json();
  const data=await response.arrayBuffer();
  const config=JSON.parse(new TextDecoder().decode(data));
  if(config.edition!=="AI4LCA Community" || config.version!=="1.0" || !config.fit)
    throw Error("The Community Edition files are out of date. Refresh the page.");
  const digest=await crypto.subtle.digest("SHA-256",data);
  config.model_sha256=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,"0")).join("");
  return config;
}

async function start(){
  lock(true);
  setupPrivacy();
  try{
    cfg=await configuration();
    el("samples").add(new Option("Choose an example","",true,true));
    el("samples").options[0].disabled=true;
    for(const s of cfg.samples) el("samples").add(new Option(s.name,s.id));
    for(const [id,[h,f,v,w]] of Object.entries(cfg.recipes))
      el("recipe").add(new Option(id+"   ·   "+h.toFixed(2)+" mm layer   ·   "+f+"% infill   ·   "+v+" mm/s   ·   "+w+" walls",id));
    el("recipe").add(new Option("Custom · edit parameters below","custom"));
    el("recipe").value=recipe;
    setupControls();
    set("aboutVersion",(publicPage?"Community ":"Research ")+cfg.version);
    el("aboutVersion").hidden=false;
    set("model-id",(cfg.edition || "AI4LCA Research")+"  ·  v"+cfg.version+"  ·  Model "+cfg.model_sha256.slice(0,16));
    el("assumptions").append(textNode("p","PLA and PETG use 2021 virgin Prusament spool factors. ABS uses a resin proxy with 98% filament yield, Ontario conversion and lightweight packaging. PETG power is assumed. Open Calculation inputs for current factors."));
    lock(false);
    await loadPart(cfg.samples[0],"as_is",{initial:true});
  }catch(e){
    lock(false);
    if(publicPage){
      switchTab("about");
      el("tab-about").disabled=false;
      el("aboutVersion").hidden=true;
      el("serviceStatus").hidden=false;
      set("serviceMessage",e.message+" Reload to try again.");
      el("retryConnection").onclick=()=>location.reload();
    }else showError(e.message);
    set("filename","Unable to start");
  }
}
start();
