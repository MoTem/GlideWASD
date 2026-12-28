"use strict";
const vm=require("node:vm"),fs=require("node:fs"),assert=require("node:assert/strict");
const source=f=>fs.readFileSync(__dirname+"/../extension/"+f+".js","utf8");
class Node {
  constructor(selector){this.selector=selector;this.events={};}
  matches(s){return s.split(",").includes(this.selector);}
  addEventListener(name,fn,opt){
    this.events[name]=fn;
    opt?.signal.addEventListener("abort",()=>delete this.events[name],{once:true});
  }
}
const win=new Node(), doc=new Node(),root=new Node(),box=new Node(),editor=new Node("[data-lexical-editor]");
const wrap=new Node("shreddit-composer");
doc.scrollingElement=doc.activeElement=root;
Object.assign(box,{scrollHeight:900,clientHeight:400,scrollTop:0,scrollBy(o){this.scrollTop+=o.top;}});
doc.elementFromPoint=()=>({shadowRoot:{elementFromPoint:()=>box}});
const icons=[],titles=[];
const browser={runtime:{id:"glide",onInstalled:{addListener(){}},onMessage:{addListener(fn){browser.runtime.receive=fn;}},
sendMessage:async m=>browser.runtime.receive(m,{id:"glide",tab:{id:17}})},
action:{setIcon:o=>icons.push(o),setTitle:o=>titles.push(o)},
storage:{local:{get:async()=>({hints:false}),set:async()=>{},onChanged:{addListener(){}}}}};
vm.runInNewContext(source("worker"),{browser});
const env=vm.createContext({browser,window:win,document:doc,location:{hostname:"www.reddit.com"},Element:Node,
performance,AbortController,clearTimeout,getComputedStyle:()=>({overflowY:"auto"}),matchMedia:()=>({matches:false}),
requestAnimationFrame:()=>17,cancelAnimationFrame(){}});
for(const f of ["model","motion"])vm.runInContext(source(f),env);
function key(key,extra={}){
 let prevented=false,stopped=false;
 const event={isTrusted:true,key,code:key,composedPath:()=>[doc.activeElement],preventDefault(){prevented=true;},
  stopImmediatePropagation(){stopped=true;},stopPropagation(){stopped=true;},...extra};
 win.events.keydown(event);
 if(!stopped)editor.events.keydown?.(event);
 return [prevented,stopped];
}
setImmediate(()=>{
 assert.deepEqual(key("s"),[true,true]);assert.equal(box.scrollTop,150);
 key("3");key("s");assert.equal(icons.at(-1).path,"icons/moving.svg");
 wrap.shadowRoot={activeElement:editor};doc.activeElement=wrap;
 win.events.focusin({composedPath:()=>[editor,wrap]});
 assert.equal(icons.at(-1).path,"icons/glide.svg");
 assert.equal(icons.at(-1).tabId,17);
 for(const k of "wasdqezx123")assert.deepEqual(key(k,{composedPath:()=>[editor,wrap]}),[false,true]);
 assert.deepEqual(key("s",{ctrlKey:true}),[false,false]);
 assert.deepEqual(key("s",{isComposing:true}),[false,false]);
 win.events.focusout();
 doc.activeElement=new Node("textarea");
 assert.equal(key("s")[0],false);
 win.events.focusout();doc.activeElement=root;
 assert.deepEqual(key("s"),[true,true]);assert.equal(icons.at(-1).path,"icons/moving.svg");
 console.log("PASS: Reddit nested panel, editor focus, native text entry, bubbling, IME, resume and toolbar transitions");
});
