"use strict";
const assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs");
const read=name=>fs.readFileSync(__dirname+"/../extension/"+name,"utf8");
const manifest=JSON.parse(read("manifest.json"));
for(const file of [...manifest.background.scripts,"motion.js","panel.js","sites.js"])new vm.Script(read(file));
for(const icon of Object.values(manifest.icons))read(icon);
const root={scrollTop:0,scrollLeft:0,isConnected:true,scrollBy(o){this.scrollTop+=o.top||0;this.scrollLeft+=o.left||0;},scrollTo(o){this.scrollTop=o.top;}};
const handlers={},hooks=[],frames=new Map(), patch=[],badges=[];
let seq=0;
function addEventListener(k,fn,{signal}={}){
  handlers[k]=fn;
  signal?.addEventListener("abort",()=>delete handlers[k]);
}
class Element{matches(){return false;}}
const nested=Object.assign(new Element(),root,{scrollHeight:1000,clientHeight:400,parentElement:root});
const state={hints:false};
const document={scrollingElement:root,activeElement:root,elementFromPoint:()=>nested,addEventListener,hasFocus:()=>true};
const env=vm.createContext({browser:{runtime:{sendMessage:async m=>badges.push(m.moving)},
  storage:{local:{get:async()=>state,set:async data=>patch.push(data),onChanged:{addListener:f=>hooks.push(f)}}}},
  window:{addEventListener},document,Element,location:{hostname:"a.example.com"},URL,
  requestAnimationFrame:f=>{frames.set(++seq,f);return seq;},cancelAnimationFrame:id=>frames.delete(id),
  performance,AbortController,setTimeout,clearTimeout,getComputedStyle:()=>({overflowY:"auto"}),matchMedia:()=>({matches:false})});
function execute(file){return vm.runInContext(read(file),env);}
execute("model.js");execute("sites.js");
const G=env.Glide,rules=new Set(read("suffixes.txt").split("\n"));
assert(rules.size>9500);
for(const [input,output] of [
 ["https://news.bbc.co.uk/sport?z=5","bbc.co.uk"],["a.example.com","example.com"],
 ["me.blog.github.io","blog.github.io"],["user.blogspot.com","user.blogspot.com"],["localhost:9010","localhost"],
 ["www.city.kawasaki.jp","city.kawasaki.jp"],["127.0.0.1:8080","127.0.0.1"],
 ["https://BÜCHER.de/path","xn--bcher-kva.de"],["[::1]:8080","[::1]"]
])assert.equal(env.parseSite(input,rules),output);
for(const s of ["https://example.org@evil.com","file:///etc/","co.uk","github.io","not a URL","javascript:alert(1)"])assert.throws(()=>env.parseSite(s,rules));
assert.equal(env.parseSite("shop.example.com",rules,true),"=shop.example.com");
assert(!G.match("badexample.com","example.com"));
assert(!G.match("shop.example.com","=example.com"));
assert(G.permits("news.example.com",{mode:"allow",allow:["example.com"]}));
assert(!G.permits("news.example.com",{mode:"block",block:["example.com"]}));
assert.equal(G.preferences({profiles:{"example.com":{step:10,rate:1900}}}).profiles["example.com"].rate,1200);
assert.equal(G.preferences({step:0}).step,25);
assert.equal(G.preferences({keys:{...G.keys,north:"s"}}).keys.north,"w");
const wait=()=>new Promise(r=>setImmediate(r));
function key(key,extra={}){
  let captured=false;
  handlers.keydown?.({key,isTrusted:true,composedPath:()=>[],preventDefault(){captured=true;},stopImmediatePropagation(){},...extra});
  return captured;
}
function frame(t){for(const [id,fn] of [...frames]){frames.delete(id);fn(t);}}
(async()=>{
 execute("motion.js");execute("motion.js");await wait();assert.equal(hooks.length,1);
 assert(!key("s",{ctrlKey:true}));assert(!key("s",{isComposing:true}));
 assert(!key("s",{composedPath:()=>[Object.assign(new Element(),{isContentEditable:true})]}));
 document.pointerLockElement={};assert(!key("w"));document.pointerLockElement=null;
 assert(key("s"));assert.equal(root.scrollTop,150);
 handlers.pointermove({clientX:8,clientY:8});key("s");assert.equal(nested.scrollTop,150);assert.equal(root.scrollTop,150);
 handlers.pointerout({relatedTarget:null});
 key("3");key("3",{repeat:true});key("s");key("s",{repeat:true});
 assert.equal(frames.size,1);
 for(let i=0;i<=100;i++)frame(i*10);
 assert.equal(root.scrollTop,210);
 key("Escape");assert.equal(frames.size,0);
 key("s");handlers.blur();assert.equal(frames.size,0);
 key("s");handlers.wheel();assert.equal(frames.size,0);
 key("s");state.sites={block:["example.com"]};await hooks[0]({sites:{newValue:{}}});assert.equal(frames.size,0);assert(!handlers.keydown);
 state.sites={block:[]};await hooks[0]({sites:{newValue:{}}});assert(handlers.keydown);state.power=false;await hooks[0]({power:{newValue:false}});assert(!handlers.keydown);state.power=true;await hooks[0]({power:{newValue:true}});assert(handlers.keydown);
 await hooks[0]({profiles:{newValue:{"example.com":{step:50,rate:5}}}});key("s");assert.equal(root.scrollTop,260);
 key("3");key("s");for(let i=0;i<=200;i++)frame(i*5);assert.equal(root.scrollTop,265);
 root.scrollBy=()=>{};for(let i=201;i<=250;i++)frame(i*5);assert.equal(frames.size,0);
 console.log("PASS: package, public/private suffixes, site filters, settings, input protection, nested scrolling, timing, cancellation, boundaries and revocation");
})().catch(e=>{console.error(e);process.exitCode=1});
