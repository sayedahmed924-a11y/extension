(function(root){
"use strict";
const norm=v=>String(v==null?"":v).toLowerCase().replace(/[أإآ]/g,"ا").replace(/ة/g,"ه").replace(/ى/g,"ي").replace(/\\s+/g," ").trim();
function fingerprint(row){return [row.code,row.subject,row.hours,row.grade,row.semester,row.stage,row.attemptDate].map(norm).join("¦");}
function deduplicate(rows){const seen=new Map(),out=[],duplicates=[];for(const row of rows||[]){const key=fingerprint(row);if(seen.has(key)){duplicates.push({key,keptIndex:seen.get(key),duplicate:row});continue;}seen.set(key,out.length);out.push({...row});}return {rows:out,duplicates,removed:duplicates.length};}
root.CUDedupEngine=Object.freeze({fingerprint,deduplicate,version:"1.0.0"});
})(typeof window!=="undefined"?window:globalThis);
