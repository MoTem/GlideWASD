"use strict";
globalThis.Glide = (() => {
  const commands = {
    north:["Up","w"], west:["Left","a"], south:["Down","s"], east:["Right","d"],
    slower:["Slower","z"], faster:["Faster","x"], cruise:["Toggle auto mode","3"],
    first:["Top","1"], last:["Bottom","2"], prev:["Send left arrow","q"], next:["Send right arrow","e"]
  };
  const keys = Object.fromEntries(Object.entries(commands).map(([id,[,k]])=>[id,k]));
  const defaults = {power:true,auto:false,smooth:true,hints:true,game:true,boost:0,profiles:{},step:150,rate:60,keys};
  const policy = {block:[]};
  const ranges = {step:[25,1000],rate:[5,1200]};
  const clamp = (id,v) => Math.min(ranges[id][1],Math.max(ranges[id][0],Math.round(v)));
  function validKey(k) {
    return typeof k==="string" && (/^[a-z0-9]$/.test(k) ||
      ["arrowdown","arrowup","arrowleft","arrowright","home","end","pageup","pagedown",",",".","/",";","-","="].includes(k));
  }
  function preferences(input={}) {
    const out = {...defaults};
    for(const id of ["power","auto","smooth","hints","game"]) if(typeof input[id]==="boolean") out[id]=input[id];
    for(const id of Object.keys(ranges)) if(Number.isFinite(input[id])) out[id]=clamp(id,input[id]);
    if(Number.isFinite(input.boost))out.boost=Math.max(0,Math.min(100,Math.round(input.boost)));
    if(input.profiles && typeof input.profiles==="object"){
      out.profiles={};
      for(const [site,p] of Object.entries(input.profiles)){
        if(site.length<254 && /^[a-z0-9.:[\]-]+$/.test(site) && Number.isFinite(p?.step) && Number.isFinite(p?.rate)){
          out.profiles[site]={step:clamp("step",p.step),rate:clamp("rate",p.rate)};
        }
      }
    }
    if(input.keys){
      const pairs=Object.keys(keys).map(k=>[k,input.keys[k]]);
      if(pairs.every(([,v])=>validKey(v)) && new Set(pairs.map(p=>p[1])).size===pairs.length) out.keys=Object.fromEntries(pairs);
    }
    return out;
  }
  function match(host,site) {
    return host===site || (!site.startsWith("=") && host.endsWith("."+site)) || site==="="+host;
  }
  function blocked(p){
    return Array.isArray(p?.block)?p.block.filter(s=>typeof s==="string"&&s.length>0):[];
  }
  function permits(host,p){
    return !blocked(p).some(site=>match(host.replace(/\.$/,""),site));
  }
  return {commands,keys,defaults,policy,ranges,clamp,validKey,preferences,permits,match,blocked};
})();
