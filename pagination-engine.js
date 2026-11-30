(function(root){
"use strict";
function inspect(doc){const candidates=Array.from(doc.querySelectorAll('a,button,[role="button"]')).filter(el=>{const s=[el.textContent,el.getAttribute("aria-label"),el.title,el.rel].join(" ").toLowerCase();return /next|التالي|التالى|الصفحة التالية|›|»/.test(s)||el.getAttribute("rel")==="next";});return {candidates:candidates.slice(0,40).map(el=>({text:String(el.textContent||"").trim().slice(0,100),ariaLabel:el.getAttribute("aria-label")||"",href:el.tagName==="A"?el.href:"",disabled:!!el.disabled||el.getAttribute("aria-disabled")==="true"})),currentPage:(typeof doc.querySelector==="function"?(doc.querySelector('[aria-current="page"],.pagination .active,.page-item.active')||{}).textContent?.trim():"")||"",status:candidates.some(x=>!x.disabled)?"more-pages-may-exist":"unknown"};}
root.CUPaginationEngine=Object.freeze({inspect,version:"1.0.0"});
})(typeof window!=="undefined"?window:globalThis);
