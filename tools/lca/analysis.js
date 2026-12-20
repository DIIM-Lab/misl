"use strict";

function setupControls(){
  const ranges=el("ranges");
  for(const label of ["Parameter","Minimum","Maximum"]) ranges.append(textNode("span",label));
  for(const key of fieldKeys){
    const input=el(key);
    const [lo,hi]=cfg.bounds[key];
    input.min=lo;
    input.max=hi;
    input.nextElementSibling.textContent=lo+" – "+hi;
    input.oninput=edit;
    ranges.append(textNode("span",fields[key]));
    for(const prefix of ["min_","max_"]){
      const limit=input.cloneNode(false);
      limit.id=prefix+key;
      limit.setAttribute("aria-label",(prefix==="min_"?"Minimum ":"Maximum ")+fields[key]);
      ranges.append(limit);
    }
  }
  resetLimits();
  for(const c of cfg.lcia.categories){
    if(!c.screen_only) el("otherGoals").append(new Option(c.label,c.key));
  }
  set("methodLimits",cfg.lcia.limitations);
  el("editBuild").onclick=()=>{
    switchTab("assessment");
    const target=dirty ? el("layer_mm") : el("recipe");
    target.focus({preventScroll:true});
    target.closest(".settings").scrollIntoView({block:"center"});
  };
  for(const b of el("views").children) b.onclick=()=>switchView(b.value);
  el("undo").onclick=discardEdit;
  el("editRecipe").onsubmit=async e=>{
    e.preventDefault();
    if(!dirty || loading) return;
    const settings=Object.fromEntries(fieldKeys.map(k=>[k,el(k).valueAsNumber]));
    const preset=Object.keys(cfg.recipes).find(id=>cfg.recipes[id].every((v,i)=>settings[fieldKeys[i]]===v));
    await loadPart(file,result.pose,{recipe:preset || "custom",settings});
  };
  el("search").onsubmit=runSearch;
  el("search").oninput=()=>{invalidateSearch();showGoal();updateLimits();};
  el("search").addEventListener("invalid",()=>{el("constraints").open=true;},true);
  el("clearLimits").onclick=resetLimits;
  el("impactExport").onclick=()=>exportFile("lciaCsv");
  for(const id of ["saveRanks","saveSearch"]) el(id).onclick=()=>exportFile(id);
}

function setupTabs(){
  const tabs=Array.from(document.querySelectorAll(".workflow [role=tab]"));
  let previousTab="assessment";
  function showProfessional(){
    if(!el("professional").hidden) return;
    previousTab=tabs.find(tab=>tab.getAttribute("aria-selected")==="true").getAttribute("aria-controls");
    switchTab("professional");
    window.scrollTo(0,0);
  }
  if(publicPage){
    if(location.hash==="#professional") showProfessional();
    window.addEventListener("hashchange",()=>{
      if(location.hash==="#professional") showProfessional();
      else if(!el("professional").hidden) switchTab(previousTab);
    });
  }
  tabs.forEach((tab,i)=>{
    tab.onclick=()=>{
      const id=tab.getAttribute("aria-controls");
      if(id!=="professional") return switchTab(id);
      // Keep focus on the tab instead of letting fragment navigation move it to the panel.
      if(location.hash!=="#professional") history.pushState(null,"","#professional");
      showProfessional();
    };
    tab.onkeydown=e=>{
      const moves={ArrowRight:(i+1)%tabs.length,ArrowLeft:(i+tabs.length-1)%tabs.length,
                   Home:0,End:tabs.length-1};
      const next=tabs[moves[e.key]];
      if(!next) return;
      e.preventDefault();
      next.focus();
      next.click();
    };
  });
}
function setHeading(id){
  const title={assessment:"Impact assessment",optimization:"Recipe optimization",professional:"AI4LCA Professional",about:"About AI4LCA"}[id];
  set("pageHeading",title);
  document.title=id==="about" || id==="professional"?title:"AI4LCA · "+title;
}
// Optimization exports the applied assessment. About prints its own credits.
window.addEventListener("beforeprint",()=>{if(!el("optimization").hidden) setHeading("assessment");});
window.addEventListener("afterprint",()=>{if(!el("optimization").hidden) setHeading("optimization");});

function switchTab(id){
  if(id!=="professional" && publicPage && location.hash==="#professional")
    history.replaceState(history.state,"",location.pathname+location.search);
  setHeading(id);
  const calculator=id==="assessment" || id==="optimization";
  el("uploadNotice").hidden=!calculator || !publicPage;
  el("buildActions").hidden=!calculator;
  for(const tab of document.querySelectorAll(".workflow [role=tab]")){
    const panel=el(tab.getAttribute("aria-controls"));
    const visible=panel.id===id;
    tab.setAttribute("aria-selected",String(visible));
    tab.tabIndex=visible?0:-1;
    panel.hidden=!visible;
  }
  if(id==="optimization"){
    const note=dirty ? "The current build uses the last applied recipe. Select Edit settings to update or cancel your changes before searching." : selected.warnings;
    set("baselineNote",note);
    el("baselineWarning").hidden=!note;
  }
}
function switchView(value){
  active("views",value);
  for(const b of el("views").children) el(b.value).hidden=b.value!==value;
}
function renderBaseline(r){
  set("baselineFile",file.name);
  set("baselineContext",el("summary").textContent);
  set("baselineLayer",r.layer_mm+" mm");
  set("baselineFill",r.infill_pct+"%");
  set("baselineSpeed",r.speed_mm_s+" mm/s");
  set("baselineWalls",r.wall_count);
  set("baselineClimate",impact(r[region+"_total_gCO2e"]));
  set("baselineTime",el("time").textContent);
  set("baselineMass",grams(r.filament_g));
}
function edit(){
  if(dirty) return;
  dirty=true;
  el("pending").hidden=false;
  el("recipe").value="custom";
  el("error").hidden=true;
  invalidateSearch();
  lock(loading);
}
function discardEdit(){
  for(const k of fieldKeys) el(k).value=selected[k];
  el("recipe").value=recipe;
  el("pending").hidden=true;
  dirty=false;
  lock(loading);
}
function categoryFor(id){
  return cfg.lcia.categories.find(c=>c.key===id);
}
function renderImpacts(r){
  const data=cfg.lcia;
  const partial=polymer==="PETG";
  set("coverage",partial ? "PETG · "+locations[region]+" electricity only. No matching resin inventory. Dashes indicate unavailable values." :
    polymer+" resin and "+locations[region]+" print electricity per build. Filament conversion, losses and packaging are excluded.");
  el("coverage").classList.toggle("incomplete",partial);
  const rows=data.categories.map(c=>{
    const tr=document.createElement("tr");
    const label=textNode("th",c.label+(c.screen_only?" *":""));
    label.scope="row";
    label.append(textNode("small",c.unit));
    tr.append(label);
    for(const key of ["resin_"+c.key, region+"_print_"+c.key, region+"_"+c.key]){
      const cell=textNode("td",number(r[key]));
      cell.title=r[key]==null?"Unavailable":r[key]+" "+c.unit;
      tr.append(cell);
    }
    return tr;
  });
  el("categories").replaceChildren(...rows);
  set("lciaSource",data.sources[polymer].label+". "+data.grids[region].label+
      " uses a regional generation mix with US inventories. * Toxicity indicators are sensitive to metal emissions and are excluded from optimization.");
  // Keep a self-contained LCIA page in the PDF regardless of the active tab.
  const copy=el("impacts").cloneNode(true);
  copy.hidden=false;
  copy.removeAttribute("id");
  copy.querySelector("button").remove();
  for(const child of copy.querySelectorAll("[id]")) child.removeAttribute("id");
  el("printImpacts").replaceChildren(textNode("h2",file.name+" · "+polymer+" · "+locations[region]+" · "+profile(r)),copy,
    textNode("p",data.limitations));
}
function impactExportRows(){
  const r=selected;
  const shared={stl:file.name,stl_sha256:result.sha256,polymer,region,pose:r.pose,recipe:r.recipe,
    ...(publicPage ? {model_edition:cfg.edition,model_version:cfg.version,model_sha256:cfg.model_sha256} : {}),
    ...valuesOf(r),filament_g:r.filament_g,print_kWh:r.print_kWh};
  const climate={...shared,method:"Pathway A",category:"Climate change",unit:"g CO2e",
    upstream:r.filament_gCO2e,printing:r[region+"_print_gCO2e"],sum:r[region+"_total_gCO2e"],
    coverage:"Spooled filament and print electricity",source:result.basis[polymer]+" ECCC grid",
    limitations:result.exclusions,category_id:null};
  return [climate,...cfg.lcia.categories.map(c=>({...shared,
    method:cfg.lcia.method,category:c.label,unit:c.unit,upstream:r["resin_"+c.key],
    printing:r[region+"_print_"+c.key],sum:r[region+"_"+c.key],coverage:r.lcia_coverage,
    source:cfg.lcia.sources[polymer].label+" · "+cfg.lcia.grids[region].label,
    limitations:cfg.lcia.limitations,category_id:c.category_id}))];
}

function invalidateSearch(){
  searchResult=null;
  el("shortlist").hidden=true;
  set("searchStatus","");
}
function resetLimits(){
  for(const [key,v] of Object.entries(cfg.limits)) el(key).value=v??"";
  updateLimits();
  invalidateSearch();
}
function updateLimits(){
  const changed=Object.entries(cfg.limits).filter(([k,v])=>el(k).value!==String(v??"")).length;
  set("limitCount",changed?" · "+changed+" changed":" · Default range");
  for(const key of fieldKeys){
    const low=el("min_"+key),high=el("max_"+key);
    high.setCustomValidity(low.valueAsNumber>high.valueAsNumber?"Maximum must be at least the minimum.":"");
  }
}
function showGoal(){
  const goal=el("objective").value, cat=categoryFor(goal);
  const message=cat?"Resin and print electricity in "+cat.unit+" per print. Filament conversion is excluded." :
    goal==="balanced"?"Equal weight after scaling each criterion to its feasible range. Finer layers favor resolution." :
    "The search includes custom settings beyond the ten training recipes.";
  set("goalHelp",message+(polymer==="PETG"?" TRACI objectives need a PETG resin inventory.":""));
}
async function runSearch(e){
  e.preventDefault();
  if(dirty || loading || !selected) return;
  const options={pose:result.pose,material:polymer,recipe,region,objective:el("objective").value};
  if(recipe==="custom") Object.assign(options,valuesOf(selected));
  for(const key of Object.keys(cfg.limits)){
    if(el(key).value!=="") options[key]=el(key).value;
  }
  invalidateSearch();
  lock(true);
  el("error").hidden=true;
  set("busy","Comparing recipes…");
  set("searchStatus","Comparing recipes…");
  try{
    const report=await requestReport("optimize",file,options);
    if(report.sha256!==result.sha256 || report.model_sha256!==cfg.model_sha256 || report.version!==cfg.version)
      throw Error("The model or file changed. Reload before comparing.");
    searchResult=report;
    renderSearch(report);
  }catch(err){
    invalidateSearch();
    set("searchStatus",err.message);
  }finally{lock(false);}
}
function renderSearch(report){
  const opt=report.optimization;
  if(!report.rows.length){
    set("searchStatus","None of the "+fmt(opt.evaluated,0)+" recipes meet these limits. Increase the time or filament cap.");
    el("constraints").open=true;
    return;
  }
  const cat=categoryFor(opt.objective);
  const baseline=opt.baseline;
  const best=report.rows[0];
  const carbon=region+"_total_gCO2e";
  set("searchStatus",fmt(opt.evaluated,0)+" evaluated · "+fmt(opt.feasible,0)+" feasible · "+fmt(opt.pareto_count,0)+" Pareto efficient");
  set("bestTitle",el("objective").selectedOptions[0].text+" · "+polymer+" / "+locations[region]);
  const field=cat?region+"_"+cat.key:({time:"time_s",filament:"filament_g"}[opt.objective]||carbon);
  const metric=cat?cat.label.toLowerCase():({time:"print time",filament:"filament"}[opt.objective]||"climate impact");
  const delta=(best[field]-baseline[field])/baseline[field]*100;
  const change=Math.abs(delta)<.05?"changes "+metric+" by less than 0.05%.":
    "has "+fmt(Math.abs(delta),1)+"% "+(delta<0?"lower":"higher")+" "+metric+".";
  set("comparison","Compared with the current build, the first recipe "+change+
    (opt.baseline_feasible?"":" The current build is outside your limits.")+
    " Check strength and resolution before adopting it.");
  const head=document.createElement("tr");
  const headings=["Recipe","Layer · mm","Infill","Speed · mm/s","Walls","Time · min","Filament · g","g CO₂e"];
  if(cat) headings.push(cat.unit);
  headings.push("Action");
  head.append(...headings.map(h=>textNode("th",h)));
  el("rankHead").replaceChildren(head);
  el("ranks").replaceChildren(...[baseline,...report.rows].map((r,i)=>{
    const tr=document.createElement("tr");
    const label=i===0?"Current":r.recipe==="custom"?"Custom":r.recipe;
    const td=document.createElement("td");
    const cols=[r.layer_mm,r.infill_pct+"%",r.speed_mm_s,r.wall_count,fmt(r.time_s/60,1),fmt(r.filament_g),fmt(r[carbon])];
    if(cat) cols.push(number(r[field]));
    tr.append(textNode("th",label),...cols.map((v,j)=>{
      const cell=textNode("td",v);
      cell.dataset.label=headings[j+1];
      return cell;
    }),td);
    if(i){
      if(fieldKeys.every(k=>r[k]===baseline[k])) td.textContent="Applied";
      else{
        const use=textNode("button","Use recipe");
        use.setAttribute("aria-label","Use recipe "+i+" · "+profile(r));
        use.onclick=async ()=>{
          if(loading || dirty) return;
          if(!await loadPart(file,result.pose,{recipe:r.recipe,settings:valuesOf(r)})) return;
          switchTab("assessment");
          switchView(cat?"impacts":"inventory");
          el("tab-assessment").focus({preventScroll:true});
          document.querySelector(".result").scrollIntoView({block:"center"});
        };
        td.append(use);
      }
    }
    return tr;
  }));
  set("rankNote","Showing "+report.rows.length+" of "+opt.pareto_count+" Pareto-efficient recipes. The first minimizes the selected objective on the tested grid. Other rows illustrate trade-offs. Custom combinations have not been validated in Cura.");
  el("shortlist").hidden=false;
  el("bestTitle").focus({preventScroll:true});
  el("shortlist").scrollIntoView({block:"start"});
}
