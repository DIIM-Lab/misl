"use strict";

// One dedicated worker per open page. Only geometry summaries are retained between runs.
importScripts("geometry-worker.js", "community-search.js");

function estimatePrint(g, profile, fit) {
  const [layer, pct, speed, walls] = profile;
  const volume = g.volume_cm3, area = 100*g.area_cm2;
  const fill = pct/100, wall = g["wall_"+walls], core = g["core_"+walls];
  const skin = Math.max(0, 1-wall-(pct===100 ? 0 : core));
  const outer = g.wall_1, part = 1-core*(1-fill);
  const shadow = g.shadow_cm3/volume;
  const support = .15*Math.max(g.void_ratio, shadow);
  const curved = 1-(g.horizontal_mm2+g.vertical_mm2)/area;
  const overhang = g.overhang_mm2/area;
  const features = {
    bias:1, part, support, skin, outer, core, fill, solid:Number(pct===100),
    speed, walls, shadow, spread:shadow-g.raw_gap_cm3/volume, overhang, curved,
    travel:g.z_mm*speed/volume, specific:g.area_cm2/volume, ucurved:(1-fill)*curved,
    ubed:(1-fill)*g.bed_mm2/area, uoverhang:(1-fill)*overhang, uskin:(1-fill)*skin
  };
  const correction = term => Object.entries(fit[term])
    .reduce((sum,[name,coef])=>sum+features[name]*coef, 0);
  const partVolume = volume*Math.max(.01, Math.min(1.2, part+correction("part")));
  const supportVolume = support ? volume*Math.max(0, support+correction("support")) : 0;
  const seconds = volume*1000/(.4*layer*speed) *
    Math.max(.01, part+support, part+support+skin+outer+correction("time"));
  if (![partVolume,supportVolume,seconds].every(Number.isFinite))
    throw Error("Unable to calculate a finite estimate. Check the part dimensions and print settings.");
  return [partVolume,supportVolume,seconds];
}

function buildRow(cfg,g,polymer,recipe,profile){
  const [layer_mm, infill_pct, speed_mm_s, wall_count] = profile;
  const [part,support,time_s] = estimatePrint(g,profile,cfg.fit);
  const {density,power,grid,factors} = cfg.factors;
  const filament_g = (part+support)*density[polymer];
  const print_kWh = time_s*power[polymer]/3600000;
  const filament_gCO2e = filament_g*factors[polymer];
  const row = {
    polymer,recipe,layer_mm,infill_pct,speed_mm_s,wall_count,
    part_g:part*density[polymer],support_g:support*density[polymer],filament_g,
    time_s,print_kWh,filament_gCO2e,density_g_cm3:density[polymer],mean_W:power[polymer],
    filament_kgCO2e_per_kg:factors[polymer],
    lcia_coverage:polymer==="PETG" ? "TRACI 2.2 · print electricity only · resin unavailable" :
      "TRACI 2.2 · resin and print electricity"
  };
  for(const region of ["ON","QC"]){
    row[region+"_grid_gCO2e_per_kWh"] = grid[region];
    row[region+"_print_gCO2e"] = print_kWh*grid[region];
    row[region+"_total_gCO2e"] = filament_gCO2e+print_kWh*grid[region];
  }
  for(const {key,factors,grid_factors} of cfg.lcia.categories){
    const resin = factors[polymer]==null ? null : filament_g/1000*factors[polymer];
    row["resin_"+key] = resin;
    for(const region of ["ON","QC"]){
      const electricity=print_kWh*grid_factors[region];
      row[region+"_print_"+key]=electricity;
      row[region+"_"+key]=resin==null ? null : resin+electricity;
    }
  }
  return row;
}

const parameters = ["layer_mm","infill_pct","speed_mm_s","wall_count"];

function communityReport(cfg, g, sha256, filename, settings, optimize){
  const {material,recipe,pose}=settings;
  const current=recipe==="custom" ? parameters.map(k=>settings[k]) : cfg.recipes[recipe];
  if(!cfg.materials.includes(material) || !Array.isArray(current) ||
     !Number.isInteger(current[3]) || parameters.some((name,i)=>{
       const [lo,hi]=cfg.bounds[name];
       return !Number.isFinite(current[i]) || current[i]<lo || current[i]>hi;
     })) throw Error("Check the material and print settings.");
  const evaluate=(name,profile)=>buildRow(cfg,g,material,name,profile);
  const result=optimize ? communitySearch(cfg,settings,evaluate) : {rows:[evaluate(recipe,current)]};
  const records=result.optimization ? [result.optimization.baseline,...result.rows] : result.rows;
  const outside=Object.entries(cfg.ranges).some(([name,[lo,hi]])=>
    g[name]<lo-1e-5*Math.max(1,lo) || g[name]>hi+1e-5*Math.max(1,hi));
  for(const row of records){
    const warnings=[];
    if(outside) warnings.push("Part geometry is outside the calibration range. Check this estimate in Cura.");
    if(g.bed_mm2 < 1e-5) warnings.push("No flat face at bed height. Check adhesion and support in Cura.");
    if(row.recipe==="custom"){
      warnings.push("This recipe was outside the ten pilot combinations. Check in Cura.");
      if(row.infill_pct>60) warnings.push("Only R10 at 100% infill was tested above 60%.");
    }
    Object.assign(row,{stl:filename,pose,stl_sha256:sha256,model_sha256:cfg.model_sha256,
      model_edition:cfg.edition,printer:cfg.printer,warnings:warnings.join(" ")});
  }
  const {x_mm,y_mm,z_mm,area_cm2,volume_cm3,triangles}=g;
  return {
    ...result, filename,sha256,pose,orientation:cfg.poses[pose],
    geometry:{x_mm,y_mm,z_mm,area_cm2,volume_cm3,triangles},
    model_edition:cfg.edition,version:cfg.version,model_sha256:cfg.model_sha256,
    printer:cfg.printer,scope:cfg.scope,exclusions:cfg.exclusions,basis:cfg.basis,
    lcia:cfg.lcia,generated_utc:new Date().toISOString(),
    warnings:[...new Set(records.map(row=>row.warnings).filter(Boolean))]
  };
}

let last;
self.onmessage=async ({data:{id,cfg,fileId,filename,data,settings,optimize}})=>{
  try{
    if(data){
      const g=describe(data,settings.pose);
      const digest=await crypto.subtle.digest("SHA-256",data);
      const hash=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,"0")).join("");
      last={fileId,pose:settings.pose,g,hash};
    }
    if(last?.fileId!==fileId || last.pose!==settings.pose) throw Error("Reload this part to update its geometry.");
    self.postMessage({id,report:communityReport(cfg,last.g,last.hash,filename,settings,optimize)});
  }catch(e){
    last=undefined;
    self.postMessage({id,error:e.message||"Unable to calculate this build."});
  }
};
