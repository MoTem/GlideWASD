"use strict";
(() => {
  if(globalThis.glideSession) return;
  globalThis.glideSession=true;
  const G=Glide, store=browser.storage.local;
  const vectors={north:[-1,"top"],south:[1,"top"],west:[-1,"left"],east:[1,"left"]};
  const reddit=/(^|\.)reddit\.com$/i.test(location.hostname);
  const editors='input,textarea,select,[contenteditable]:not([contenteditable="false"]),[role="textbox"],[role="searchbox"],[role="combobox"],[data-lexical-editor],.ProseMirror,.cm-content,.monaco-editor,shreddit-composer,shreddit-comment-composer,faceplate-textarea-input';
  const controls='video,audio,[role="slider"],[role="listbox"],[role="menu"],[role="spinbutton"]';
  const isEditor=node=>node instanceof Element && (node.isContentEditable||node.matches(editors));
  function focusTarget(){
    let node=document.activeElement;
    while(node?.shadowRoot?.activeElement)node=node.shadowRoot.activeElement;
    return node;
  }
  function editorFor(e){
    const path=e.composedPath();
    const editor=path.find(n=>n instanceof Element && n.matches(editors)) || path.find(isEditor);
    if(editor)return editor;
    const focused=focusTarget();
    if(isEditor(focused))return focused;
    return focused?.closest?.(editors);
  }
  // Keep native insertion and the editor's target handlers intact. Only stop
  // ordinary Reddit typing from bubbling out to document-level shortcuts.
  let protectedEditor, guardController;
  function releaseEditor(){
    guardController?.abort();
    guardController=protectedEditor=null;
  }
  function shield(editor){
    if(!reddit || !editor?.addEventListener || protectedEditor===editor)return;
    releaseEditor();
    protectedEditor=editor;
    guardController=new AbortController();
    const guard=event=>{
      if(!event.isTrusted||event.isComposing||event.ctrlKey||event.altKey||event.metaKey)return;
      if(event.key?.length===1)event.stopPropagation();
    };
    for(const type of ["keydown","keypress","keyup"])editor.addEventListener(type,guard,{signal:guardController.signal});
  }
  let prefs, session, run, point, toast, chip, hide, persist, revision=0;
  const dirty={};
  let profile, heldAt=0;
  function selectPace(){
    profile=Object.keys(prefs.profiles).find(s=>G.match(location.hostname,s));
  }
  const pace=()=>prefs.profiles[profile]||prefs;
  const playing=()=>prefs.game && (document.pointerLockElement || document.fullscreenElement?.matches("canvas") ||
    (document.fullscreenElement && document.fullscreenElement.querySelector("canvas")));
  const send=data=>browser.runtime.sendMessage(data).catch(()=>false);
  const behavior=()=>prefs.smooth && !matchMedia("(prefers-reduced-motion: reduce)").matches?"smooth":"instant";

  function note(text){
    if(!prefs.hints)return;
    if(!toast){
      toast=document.createElement("div");
      toast.style.cssText="all:initial;position:fixed;bottom:28px;left:50%;transform:translateX(-50%);z-index:2147483647;pointer-events:none";
      chip=document.createElement("div");
      chip.style.cssText="font:600 14px system-ui;background:#10182b;color:#83f6c5;padding:10px 18px;border-radius:24px;box-shadow:0 5px 18px #0003";
      toast.attachShadow({mode:"closed"}).append(chip);
      document.documentElement.append(toast);
    }
    chip.textContent=text;
    clearTimeout(hide);
    hide=setTimeout(()=>{toast?.remove();toast=chip=null;},1350);
  }

  // Resolve a single scroll surface once per action. Never scan page descendants.
  function under(x,y){
    let hit=document.elementFromPoint(x,y);
    while(hit?.shadowRoot?.elementFromPoint){
      const child=hit.shadowRoot.elementFromPoint(x,y);
      if(!child||child===hit)break;
      hit=child;
    }
    return hit;
  }
  function surface(axis,sign){
    const y=axis==="top";
    const root=document.scrollingElement || document.documentElement;
    function panel(node){
      while(node && node!==root){
        const size=y?node.scrollHeight-node.clientHeight:node.scrollWidth-node.clientWidth;
        if(size>0 && !isEditor(node)){
          const css=getComputedStyle(node);
          const rtl=!y && css.direction==="rtl";
          const pos=y?node.scrollTop:node.scrollLeft+(rtl?size:0);
          if(/^(auto|scroll|overlay)$/.test(y?css.overflowY:css.overflowX) &&
             (sign>0 ? pos<size-0.5 : pos>0.5))return node;
        }
        node=node.assignedSlot || node.parentElement || node.getRootNode().host;
      }
    }
    const hit=panel(point ? under(...point) : focusTarget());
    if(hit)return hit;
    // With a locked page behind a post or dialog, find the visible scroll pane.
    if(reddit || (y && root.scrollHeight<=root.clientHeight)){
      return panel(under(window.innerWidth/2,window.innerHeight/2)) || root;
    }
    return root;
  }
  function stop(){
    if(!run)return;
    cancelAnimationFrame(run.frame);
    run=null;
    send({kind:"motion",moving:false});
  }
  function tick(time){
    const r=run;
    if(!r)return;
    if(!r.target.isConnected || document.hidden || !document.hasFocus() || isEditor(focusTarget()))return stop();
    const dt=r.last===undefined?0:Math.min(64,time-r.last);
    r.last=time;
    r.fraction+=pace().rate*dt/1000;
    const whole=Math.floor(r.fraction+1e-9);
    if(whole){
      r.fraction-=whole;
      const field=r.axis==="top"?"scrollTop":"scrollLeft";
      const before=r.target[field];
      r.target.scrollBy({[r.axis]:whole*r.sign,behavior:"instant"});
      if(r.target[field]===before)return stop();
    }
    r.frame=requestAnimationFrame(tick);
  }
  function move(id,repeat){
    const [sign,axis]=vectors[id];
    const toggleOff=run?.id===id;
    stop();
    if(toggleOff)return note("Scrolling stopped");
    const target=surface(axis,sign);
    if(!prefs.auto){
      const now=performance.now();
      if(!repeat)heldAt=now;
      const factor=1+Math.min(1,(now-heldAt)/1000)*prefs.boost/100;
      return target.scrollBy({[axis]:sign*pace().step*factor,behavior:behavior()});
    }
    run={id,axis,sign,target,fraction:0,frame:requestAnimationFrame(tick)};
    send({kind:"motion",moving:true});
    note(G.commands[id][0]+" · "+pace().rate+" px/s · Esc to stop");
  }
  function flush(){
    clearTimeout(persist);
    if(!Object.keys(dirty).length)return;
    store.set({...dirty}).catch(()=>note("Could not save speed"));
    for(const id in dirty)delete dirty[id];
  }
  function adjust(sign){
    const id=prefs.auto?"rate":"step";
    const current=pace();
    const amount=prefs.auto?(current.rate<=60?5:current.rate<250?15:50):25;
    current[id]=G.clamp(id,current[id]+amount*sign);
    if(profile)dirty.profiles=prefs.profiles;else dirty[id]=current[id];
    note(current[id]+(prefs.auto?" px/s":" px per press"));
    clearTimeout(persist);
    persist=setTimeout(flush,200);
  }
  const claimed=new Set();
  function keydown(e){
    if(!e.isTrusted || !session)return;
    const editor=editorFor(e);
    if(editor || document.designMode==="on" || e.isComposing || e.keyCode===229){
      stop();
      if(editor)shield(editor);
      return;
    }
    if(e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey || playing())return;
    if(e.composedPath().some(n=>n instanceof Element && n.matches(controls)))return;
    const key=e.key.toLowerCase();
    if(key==="escape"){stop();return;}
    const id=Object.keys(prefs.keys).find(k=>prefs.keys[k]===key);
    if(!id)return;
    if((id==="prev"&&key==="arrowleft")||(id==="next"&&key==="arrowright"))return;
    e.preventDefault();
    claimed.add(e.code||e.key);
    e.stopImmediatePropagation();
    if(e.repeat && (id==="cruise"||prefs.auto&&vectors[id]))return;
    if(vectors[id])return move(id,e.repeat);
    if(id==="faster"||id==="slower")return adjust(id==="faster"?1:-1);
    stop();
    if(id==="cruise"){
      prefs.auto=!prefs.auto;
      store.set({auto:prefs.auto}).catch(()=>note("Could not save mode"));
      return note(prefs.auto?"Auto mode · press a direction":"Manual mode");
    }
    if(id==="first"||id==="last"){
      const end=id==="last", target=surface("top",end?1:-1);
      return target.scrollTo({top:end?target.scrollHeight:0,behavior:behavior()});
    }
    const arrow=id==="prev"?"ArrowLeft":"ArrowRight";
    for(const type of ["keydown","keyup"])e.target.dispatchEvent(new KeyboardEvent(type,{key:arrow,code:arrow,bubbles:true,cancelable:true,composed:true}));
  }
  function detach(){
    releaseEditor();claimed.clear();stop();flush();session?.abort();session=null;point=null;
    clearTimeout(hide);toast?.remove();toast=chip=null;
  }
  async function connect(){
    const ticket=++revision;
    detach();

    const values=await store.get([...Object.keys(G.defaults),"sites"]);
    if(ticket!==revision || values.power===false || !G.permits(location.hostname,values.sites))return;
    prefs=G.preferences(values);selectPace();
    session=new AbortController();
    const on=(name,fn,capture=false)=>window.addEventListener(name,fn,{signal:session.signal,passive:name!=="keydown",capture});
    on("keydown",keydown,true);
    on("keyup",e=>{
      if(e.isTrusted && claimed.delete(e.code||e.key) && !editorFor(e))e.stopImmediatePropagation();
    },true);
    on("focusin",e=>{
      const editor=editorFor(e);
      if(editor){stop();shield(editor);}
    },true);
    if(reddit)on("focusout",releaseEditor,true);
    on("compositionstart",stop,true);
    on("beforeinput",stop,true);
    on("blur",()=>{claimed.clear();stop();});
    on("pointermove",e=>{point=[e.clientX,e.clientY];});
    on("pointerout",e=>{if(!e.relatedTarget)point=null;});
    for(const name of ["pagehide","wheel","pointerdown","touchstart"])on(name,stop);

    on("pagehide",flush);
    for(const name of ["visibilitychange","pointerlockchange","fullscreenchange"])document.addEventListener(name,stop,{signal:session.signal});
  }
  store.onChanged.addListener(delta=>{
    const changed=id=>delta[id] && JSON.stringify(delta[id].newValue)!==JSON.stringify(delta[id].oldValue);
    if(["power","sites"].some(changed))return connect();
    if(!session)return;
    const patch={};
    for(const key of Object.keys(G.defaults))if(changed(key))patch[key]=delta[key].newValue;
    prefs=G.preferences({...prefs,...patch});selectPace();
    if(!prefs.auto||patch.keys)stop();
  });
  window.addEventListener("pageshow",e=>{if(e.persisted)connect();});
  connect().catch(detach);
})();
