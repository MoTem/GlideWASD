"use strict";
// Resolve locally, including private hosting suffixes and PSL exceptions.
function parseSite(raw,rules,exact=false) {
  const text=raw.trim();
  if(!text || /[\s\\]/.test(text)) throw Error("Enter a website or a complete web address.");
  let u;
  try {u=new URL(text.includes("://") ? text : "https://"+text);}
  catch {throw Error("Check the address and try again.");}
  if(!["http:","https:"].includes(u.protocol)||u.username||u.password) throw Error("Use a web address without credentials.");
  const host=u.hostname.replace(/\.$/,"");
  if(host==="localhost"||host.startsWith("[")||/^\d+(\.\d+){3}$/.test(host))return host;
  const parts=host.split(".");
  if(parts.some(x=>!/^([a-z0-9]|[a-z0-9][a-z0-9-]{0,61}[a-z0-9])$/.test(x))||host.length>253) throw Error("Invalid domain.");
  let count=1;
  for(let i=0;i<parts.length;i++){
    const name=parts.slice(i).join(".");
    if(rules.has("!"+name)){ count=parts.length-i-1; break; }
    if(rules.has(name)|| (i+1<parts.length && rules.has("*."+parts.slice(i+1).join(".")))){
      count=parts.length-i; break;
    }
  }
  if(parts.length<=count) throw Error("Enter a site name, not a public suffix.");
  return exact ? "="+host : parts.slice(-count-1).join(".");
}
async function suffixRules(){
  const response=await fetch(browser.runtime.getURL("suffixes.txt"));
  if(!response.ok) throw Error("Cannot read domain rules.");
  return new Set((await response.text()).split("\n").slice(1));
}
