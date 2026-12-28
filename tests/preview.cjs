const fs=require('node:fs');
const dest='dist/preview';
fs.mkdirSync(dest,{recursive:true});
fs.cpSync('extension',dest,{recursive:true});
const mock=`<script>
const state={};
let update=()=>{};
const grants=new Set(["http://*/*","https://*/*"]);
const browser={
 tabs:{query:async()=>[{url:"https://news.example.co.uk/article"}]},
 runtime:{getManifest:()=>({version:"1.0.3"}),getURL:p=>p},
 storage:{local:{get:async()=>structuredClone(state),set:async x=>{Object.assign(state,x);update()},onChanged:{addListener:fn=>update=fn}}},
 permissions:{contains:async({origins})=>origins.every(x=>grants.has(x)),request:async({origins})=>{origins.forEach(x=>grants.add(x));return true},remove:async({origins})=>origins.forEach(x=>grants.delete(x))}
};
</script>`;
const html=fs.readFileSync('extension/panel.html','utf8').replace('<body>','<body>'+mock);
fs.writeFileSync(dest+'/panel.html',html.replace('</body>',`<script>
async function test(){
 const check=(condition,id)=>{if(!condition)throw Error(id)};
 const wait=()=>new Promise(r=>setTimeout(r,15));
 while(!$("quick").onclick)await wait();
 check(domain==="example.co.uk","current");
 check($("quick").textContent==="Block site"&&prefs.power,"default");
 $("quick").click();await wait();check(sites.block.includes("example.co.uk"),"block");
 $("quick").click();await wait();check(!sites.block.length,"remove");
 $("power").click();await wait();check(!prefs.power,"disable");
 $("power").click();await wait();check(prefs.power,"enable");
 view("sites");$("address").value="https://docs.demo.com/path?query";$("addSite").requestSubmit();await wait();
 check(sites.block.includes("demo.com"),"paste");
 view("shortcuts");setKey("north","s");await wait();check(prefs.keys.north==="w","conflict");
 setKey("north","r");await wait();check(prefs.keys.north==="r","remap");
 $("resetKeys").click();await wait();
 view("control");$("rate").value=1000;$("rate").oninput();$("rate").onchange();await wait();check(prefs.rate===1200,"rate");
 $("resetSpeed").click();await wait();
 view(location.hash.slice(1)||"control");
 await wait();
 const overflow=[...document.querySelectorAll("button,nav,.line,h1,.track,#domain")].filter(el=>el.clientWidth && el.scrollWidth>el.clientWidth+1);
 check(!overflow.length,"overflow "+overflow.map(x=>x.id||x.tagName).join(","));
 document.title="PASS-"+page;
}
test().catch(e=>document.title="FAIL-"+e.message);
</script></body>`));
fs.writeFileSync(dest+'/sites.js',fs.readFileSync('extension/sites.js','utf8').split('async function suffixRules')[0]+'async function suffixRules(){return new Set(["com","uk","co.uk"])}');


