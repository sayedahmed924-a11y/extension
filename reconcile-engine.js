(function(root){
"use strict";
const norm=s=>String(s||"").toLowerCase().replace(/[أإآ]/g,"ا").replace(/ة/g,"ه").replace(/ى/g,"ي").replace(/\s+/g," ").trim();
function mergeCourses(oldRows,newRows){
 const out=Array.isArray(oldRows)?oldRows.map(x=>({...x})):[], incoming=Array.isArray(newRows)?newRows:[];
 for(const row of incoming){
  const key=norm(row.code)+"|"+norm(row.subject)+"|"+(row.semester||"")+"|"+norm(row.grade)+"|"+String(row.rowIndex??"");
  const idx=out.findIndex(x=>norm(x.code)+"|"+norm(x.subject)+"|"+(x.semester||"")+"|"+norm(x.grade)+"|"+String(x.rowIndex??"")===key);
  if(idx<0)out.push({...row});
  else {
   const prior=out[idx];
   out[idx]={...prior,...Object.fromEntries(Object.entries(row).filter(([,v])=>v!==""&&v!=null)),rowIndex:prior.rowIndex??row.rowIndex};
  }
 }
 return out.sort((a,b)=>(a.rowIndex??0)-(b.rowIndex??0));
}
function mergeRecord(existing,patch){
 const old=existing&&typeof existing==="object"?existing:{}, next={...old};
 const conflicts=Array.isArray(old.extractionConflicts)?old.extractionConflicts.slice():[];
 const assign=(path,value)=>{
  if(value==null||value==="")return;
  const prior=path.split(".").reduce((o,k)=>o&&o[k],next);
  if(prior!=null&&prior!==""&&String(prior)!==String(value)){
   conflicts.push({field:path,previous:prior,incoming:value,at:new Date().toISOString()});
   return;
  }
  const keys=path.split("."),last=keys.pop();let target=next;for(const k of keys)target=target[k]=target[k]||{};target[last]=value;
 };
 for(const k of ["studentName","studentNameEn","department","detectedLatestStage","masterGpa","phdGpa","masterRegDate","phdRegDate"])assign(k,patch[k]);
 if(patch.personal)for(const [k,v] of Object.entries(patch.personal))assign("personal."+k,v);
 if(patch.thesis)for(const [k,v] of Object.entries(patch.thesis))assign("thesis."+k,v);
 if(patch.hasTranscript||patch.masterCourses)next.masterCourses=mergeCourses(old.masterCourses,patch.masterCourses);
 if(patch.hasTranscript||patch.phdCourses)next.phdCourses=mergeCourses(old.phdCourses,patch.phdCourses);
 if(patch.extractionAudit)next.extractionAudit={...(old.extractionAudit||{}),...patch.extractionAudit};
 if(conflicts.length)next.extractionConflicts=conflicts.slice(-500);
 next.lastReconciledAt=new Date().toISOString();
 return next;
}
root.CUReconcileEngine=Object.freeze({mergeRecord,mergeCourses,version:"1.0.0"});
})(typeof window!=="undefined"?window:globalThis);
