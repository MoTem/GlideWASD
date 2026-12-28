"use strict";
const $=id=>document.getElementById(id);
const G=Glide, db=browser.storage.local, auth=browser.permissions;
let prefs, sites, rules, host, domain, capture, timer, page="control";
function notify(t){
  $("notice").textContent=t;
  clearTimeout(timer);
  timer=setTimeout(()=>$("notice").textContent="",3400);
}
function persist(patch){
  return db.set(patch).catch(()=>notify("Could not save. Try again."));
}
function button(text,click){
  const b=document.createElement("button");
  b.textContent=text;b.onclick=click;return b;
}
function view(name){
  page=name;capture=null;
  for(const b of document.querySelectorAll("nav button")){
    const selected=b.dataset.view===name;
    b.setAttribute("aria-pressed",selected);
    $(b.dataset.view).hidden=!selected;
  }
  $("current").hidden=name==="shortcuts";
  $("notice").textContent="";
  if(name==="shortcuts")drawKeys();
  window.scrollTo(0,0);
}
function slider(id,value){
  const input=$(id);
  input.value=id==="step"?value:Math.round(1000*Math.log(value/5)/Math.log(240));
  input.style.setProperty("--fill",100*(input.valueAsNumber-input.min)/(input.max-input.min)+"%");
  const label=value+(id==="step"?" px":" px/s");
  $(id+"Value").textContent=label;
  input.setAttribute("aria-valuetext",label);
}
function savePace(change){
  const local=prefs.profiles[domain];
  return persist(local?{profiles:{...prefs.profiles,[domain]:{...local,...change}}}:change);
}
function controls(){
  for(const id of ["power","smooth","hints","game"])$(id).checked=prefs[id];
  $("state").textContent=prefs.power?"On":"Off";
  document.body.classList.toggle("paused",!prefs.power);
  $("manual").setAttribute("aria-pressed",!prefs.auto);
  $("auto").setAttribute("aria-pressed",prefs.auto);
  $("siteRow").hidden=!domain;
  $("localSpeed").checked=!!prefs.profiles[domain];
  $("boost").value=prefs.boost;

  $("boostValue").textContent=prefs.boost+"%";
  $("boost").style.setProperty("--fill",prefs.boost+"%");
  for(const id of ["step","rate"])slider(id,(prefs.profiles[domain]||prefs)[id]);
  const k=prefs.keys;
  $("minus").textContent=k.slower.toUpperCase();
  $("plus").textContent=k.faster.toUpperCase();
  $("guide").textContent=prefs.auto?"Tap a direction to glide. Tap it again or press Esc to stop.":
    "Press or hold a direction to scroll. Press "+k.cruise.toUpperCase()+" to switch modes.";
}
function drawKeys(){
  $("bindings").replaceChildren();$("pad").replaceChildren();
  for(const [id,[name]] of Object.entries(G.commands)){
    const arrow={north:"↑",west:"←",south:"↓",east:"→"}[id];
    const key=prefs.keys[id].toUpperCase();
    const b=button(capture===id?"…":(arrow?arrow+" ":"")+key,()=>{capture=id;drawKeys();});
    b.classList.toggle("listening",capture===id);
    b.setAttribute("aria-label",name+" shortcut "+key);
    if(arrow)$("pad").append(b);
    else {
      const row=document.createElement("div");row.className="line";
      row.append(name,b);$("bindings").append(row);
    }
    b.title="Change "+name.toLowerCase();

  }
  $("prompt").textContent=capture?"Press a key for "+G.commands[capture][0]+". Esc cancels. Backspace resets.":
    "Choose a key to remap it. Backspace restores its default.";
}
function setKey(id,key){
  const used=Object.keys(prefs.keys).find(k=>k!==id&&prefs.keys[k]===key);
  if(used)return notify("Already used for "+G.commands[used][0].toLowerCase()+".");
  capture=null;
  persist({keys:{...prefs.keys,[id]:key}});
  drawKeys();
}
function preview(){
  const raw=$("address").value;
  try{$("normalized").textContent=raw?"Blocks "+parseSite(raw,rules,$("exact").checked).replace(/^=/,""):"";}
  catch{$("normalized").textContent="Enter a valid website address.";}
}
function drawList(){
  const entries=$("entries"), find=$("filter").value.trim().toLowerCase();
  entries.replaceChildren();
  const list=sites.block;
  $("listTitle").textContent="Blocked websites ("+list.length+")";
  $("filter").hidden=list.length<4&&!find;
  for(const item of list.filter(s=>s.includes(find)).sort()){
    const row=document.createElement("div");row.className="line";
    const name=document.createElement("span");
    name.textContent=item.startsWith("=")?item.slice(1)+" (exact)":item;
    const remove=button("Unblock",()=>removeRules([item]));
    remove.setAttribute("aria-label","Unblock "+name.textContent);
    row.append(name,remove);
    entries.append(row);
  }
  if(!entries.childElementCount)entries.textContent=find?"No matches":"No blocked sites";
}
const webAccess={origins:["http://*/*","https://*/*"]};
async function access(){
  const allowed=await auth.contains(webAccess);
  $("permission").hidden=allowed;
  const matching=host?sites.block.filter(s=>G.match(host,s)):[];
  const blocked=matching.length>0;
  const label=blocked?matching[0].replace(/^=/,""):domain;
  $("monogram").textContent=label?label[0].toUpperCase():"-";
  $("domain").textContent=label||"Unavailable here";
  $("domain").title=label||"";
  $("status").textContent=!domain?"Open a website":!prefs.power?"Paused globally":blocked?"Blocked here":allowed?"Active on this site":"Access needed";
  const b=$("quick");
  b.hidden=!domain;
  b.disabled=!domain;
  b.textContent=blocked?"Unblock":"Block site";
  b.classList.toggle("primary",blocked);
  b.onclick=()=>blocked?removeRules(matching):add(domain);
}
async function apply(next,extra={}){
  try{
    await db.set({...extra,sites:next});
    await refresh();
    return true;
  }catch{notify("Could not save the blocklist.");return false;}
}
function removeRules(items){
  return apply({block:sites.block.filter(s=>!items.includes(s))});
}
function add(site){
  const list=sites.block;
  if(list.some(s=>s===site||!s.startsWith("=")&&G.match(site.replace(/^=/,""),s)))return notify("This website is already blocked.");
  return apply({block:[...list.filter(s=>site.startsWith("=")||!G.match(s.replace(/^=/,""),site)),site]});
}
let generation=0;
async function refresh(){
  const n=++generation;
  const data=await db.get();
  if(n!==generation)return;
  prefs=G.preferences(data);sites={block:G.blocked(data.sites)};
  controls();drawList();if(page==="shortcuts")drawKeys();await access();
}
async function init(){
  $("version").textContent=browser.runtime.getManifest().version;
  const [tab]=await browser.tabs.query({active:true,currentWindow:true});
  rules=await suffixRules();
  try{
    const u=new URL(tab.url);
    if(["http:","https:"].includes(u.protocol)&&!["addons.mozilla.org","accounts.firefox.com"].includes(u.hostname)){
      domain=parseSite(u.origin,rules);host=u.hostname.replace(/\.$/,"");
    }
  }catch{ /* browser UI pages have no usable web origin */ }
  await refresh();
  db.onChanged.addListener(refresh);
  for(const b of document.querySelectorAll("nav button"))b.onclick=()=>view(b.dataset.view);
  for(const id of ["power","smooth","hints","game"])$(id).onchange=()=>persist({[id]:$(id).checked});
  for(const id of ["manual","auto"])$(id).onclick=()=>persist({auto:id==="auto"});
  for(const id of ["step","rate"]){
    const input=$(id);
    input.oninput=()=>{
      const value=id==="step"?input.valueAsNumber:Math.round(5*240**(input.valueAsNumber/1000));
      slider(id,value);
    };
    input.onchange=()=>savePace({[id]:parseInt($(id+"Value").textContent,10)});
  }
  $("localSpeed").onchange=()=>{
    const profiles={...prefs.profiles};
    if($("localSpeed").checked)profiles[domain]={step:prefs.step,rate:prefs.rate};
    else delete profiles[domain];
    persist({profiles});
  };
  $("boost").oninput=()=>{
    const label=$("boost").value+"%";
    $("boostValue").textContent=label;
    $("boost").style.setProperty("--fill",label);
  };
  $("boost").onchange=()=>persist({boost:$("boost").valueAsNumber});
  $("resetSpeed").onclick=()=>savePace({step:G.defaults.step,rate:G.defaults.rate});
  $("grant").onclick=async()=>{
    try{
      if(await auth.request(webAccess)) {await refresh(); notify("Access granted. Reload open pages.");}
      else notify("Allow website access in Firefox add-on permissions.");
    }catch{notify("Check website access in Firefox add-on permissions.");}
  };
  $("filter").oninput=drawList;
  $("address").oninput=$("exact").onchange=preview;
  $("addSite").onsubmit=async e=>{
    e.preventDefault();
    try{
      if(await add(parseSite($("address").value,rules,$("exact").checked))){
        e.target.reset();$("filter").value="";preview();drawList();
      }
    }catch(err){notify(err.message);}
  };
  document.addEventListener("keydown",e=>{
    if(!capture)return;
    if(e.key==="Tab"){capture=null;drawKeys();return;}
    e.preventDefault();
    if(e.key==="Escape"){capture=null;drawKeys();return;}
    if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.repeat)return;
    const key=e.key==="Backspace"?G.keys[capture]:e.key.toLowerCase();
    if(!G.validKey(key))return notify("Use a letter, number, arrow or navigation key.");
    setKey(capture,key);
  });
  $("resetKeys").onclick=()=>{capture=null;persist({keys:G.keys});};
  $("export").onclick=()=>{
    const a=document.createElement("a");
    a.href=URL.createObjectURL(new Blob([JSON.stringify({version:1,prefs,sites},null,2)],{type:"application/json"}));
    a.download="GlideWASD-settings.json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500);
  };
  $("import").onclick=()=>$("file").click();
  $("file").onchange=async e=>{
    try{
      const f=e.target.files[0];if(!f||f.size>500000)throw Error();
      const data=JSON.parse(await f.text());
      if(data.version!==1||!Array.isArray(data.sites?.block)||!data.prefs)throw Error();
      const block=[...new Set(data.sites.block.map(s=>parseSite(s.replace(/^=/,""),rules,s.startsWith("="))))];
      const clean=G.preferences(data.prefs);
      for(const site of Object.keys(clean.profiles)){
        if(parseSite(site,rules)!==site)throw Error();
      }
      confirmAction("Replace settings and blocklist?",()=>apply({block},clean));
    }catch{notify("Invalid GlideWASD backup.");}
    e.target.value="";
  };
  $("reset").onclick=()=>confirmAction("Reset shortcuts, speeds and blocklist?",()=>apply(G.policy,G.defaults));

}
function confirmAction(text,action){
  clearTimeout(timer);
  $("notice").replaceChildren(text," ",button("Confirm",()=>{notify("");action();}),button("Cancel",()=>notify("")));
}
init().catch(()=>notify("Unable to load settings. Reopen the popup."));

