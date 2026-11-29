(function(root){
"use strict";
const clean=v=>String(v==null?"":v).replace(/\s+/g," ").trim();
function capture(doc){
 if(!doc||!doc.body)return null;
 const controls=Array.from(doc.querySelectorAll("input,select,textarea,button,[contenteditable='true']")).map((el,index)=>{
  const tag=el.tagName.toLowerCase(), type=(el.type||tag).toLowerCase();
  const options=tag==="select"?Array.from(el.options||[]).map(o=>({text:clean(o.textContent),value:o.value,selected:!!o.selected,disabled:!!o.disabled})):undefined;
  return {index,tag,type,id:el.id||"",name:el.name||"",value:el.value==null?clean(el.textContent):String(el.value),text:clean(el.textContent),ariaLabel:el.getAttribute("aria-label")||"",placeholder:el.getAttribute("placeholder")||"",title:el.getAttribute("title")||"",disabled:!!el.disabled,checked:!!el.checked,hidden:type==="hidden"||el.hidden,options};
 });
 const tables=Array.from(doc.querySelectorAll("table")).map((table,tableIndex)=>({
  tableIndex,id:table.id||"",className:typeof table.className==="string"?table.className:"",
  caption:clean(table.caption&&table.caption.textContent),
  rows:Array.from(table.rows||[]).map((row,rowIndex)=>({
   rowIndex,section:row.parentElement&&row.parentElement.tagName.toLowerCase(),
   text:clean(row.textContent),
   cells:Array.from(row.cells||[]).map((cell,cellIndex)=>({
    cellIndex,tag:cell.tagName.toLowerCase(),text:clean(cell.textContent),
    colSpan:cell.colSpan||1,rowSpan:cell.rowSpan||1,
    headers:cell.getAttribute("headers")||"",scope:cell.getAttribute("scope")||""
   }))
  }))
 }));
 const blocks=Array.from(doc.querySelectorAll("h1,h2,h3,h4,p,li,dt,dd,label,[role='heading'],[class*='label'],[id*='label']"))
  .map((el,index)=>({index,tag:el.tagName.toLowerCase(),id:el.id||"",text:clean(el.textContent)}))
  .filter(x=>x.text);
 const bodyText=doc.body.textContent||doc.body.innerText||"";
 const view=doc.defaultView;
 let frameKey="top";
 try {
  if(view&&view!==view.top){
   const parts=[];let current=view;
   while(current&&current!==current.top){
    const frame=current.frameElement;
    if(!frame){parts.unshift("cross-frame");break;}
    const siblings=Array.from(frame.ownerDocument.querySelectorAll("iframe,frame"));
    parts.unshift((frame.id||frame.name||"frame")+"-"+siblings.indexOf(frame));
    current=current.parent;
   }
   frameKey=parts.join("/");
  }
 } catch(e) { frameKey="cross-frame"; }
 return {schema:"cu.raw-capture.v1",capturedAt:new Date().toISOString(),url:doc.location&&doc.location.href||"",frameKey,title:doc.title||"",language:doc.documentElement&&doc.documentElement.lang||"",bodyText,controls,tables,blocks,counts:{characters:bodyText.length,controls:controls.length,tables:tables.length,rows:tables.reduce((n,t)=>n+t.rows.length,0),cells:tables.reduce((n,t)=>n+t.rows.reduce((m,r)=>m+r.cells.length,0),0)}};
}
root.CUCaptureEngine=Object.freeze({capture,version:"1.0.0"});
})(typeof window!=="undefined"?window:globalThis);
