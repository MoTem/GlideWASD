const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const m=JSON.parse(fs.readFileSync(__dirname+"/../extension/manifest.json","utf8"));
assert.deepEqual(m.host_permissions,["http://*/*","https://*/*"]);
assert.deepEqual(m.content_scripts[0].matches,m.host_permissions);
assert(!m.optional_host_permissions);
let handler,saved;
const browser={runtime:{onInstalled:{addListener:f=>handler=f},onMessage:{addListener(){}}},
 storage:{local:{get:async()=>({sites:{mode:"allow",allow:["first.com"],block:["private.com"]}}),set:async data=>saved=data}}};
vm.runInNewContext(fs.readFileSync(__dirname+"/../extension/worker.js","utf8"),{browser});
handler().then(()=>{assert.equal(JSON.stringify(saved),'{"sites":{"block":["private.com"]}}');console.log("PASS: default hosts and migration");});
