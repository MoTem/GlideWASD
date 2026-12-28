"use strict";
// Firefox handles injection at page load. No browsing or tab enumeration.
browser.runtime.onMessage.addListener((message,sender)=>{
  if(sender.id!==browser.runtime.id||!sender.tab||message?.kind!=="motion")return;
  const tabId=sender.tab.id;
  const path=message.moving?"icons/moving.svg":"icons/glide.svg";
  const title=message.moving?"GlideWASD - Auto-scrolling (Esc to stop)":"GlideWASD";
  return Promise.all([
    browser.action.setIcon({tabId,path}),
    browser.action.setTitle({tabId,title})
  ]).catch(()=>{});
});

// Discard obsolete permission modes while keeping explicit exclusions.
browser.runtime.onInstalled.addListener(async()=>{
  const {sites}=await browser.storage.local.get("sites");
  if(sites?.mode)await browser.storage.local.set({sites:{block:sites.block||[]}});
});
