(function(root){
"use strict";
const clean=v=>String(v||"").replace(/\\s+/g," ").trim();
function inspect(doc){const tabs=Array.from(doc.querySelectorAll('[role="tab"],button[aria-controls],a[aria-controls]')).slice(0,100).map(el=>({label:clean(el.textContent||el.getAttribute("aria-label")),selected:el.getAttribute("aria-selected")==="true",controls:el.getAttribute("aria-controls")||"",disabled:!!el.disabled}));const hidden=Array.from(doc.querySelectorAll('[hidden],[aria-hidden="true"],.x-hide-display')).slice(0,100).map(el=>({id:el.id||"",role:el.getAttribute("role")||"",text:clean(el.textContent).slice(0,1500)})).filter(x=>x.text);return {tabs,hiddenPanels:hidden,status:"observed-without-activation"};}
root.CUMultiStateEngine=Object.freeze({inspect,version:"1.0.0"});
})(typeof window!=="undefined"?window:globalThis);
