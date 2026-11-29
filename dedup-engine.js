(function(root){
"use strict";
function identity(row){if(row&&row.sourceRowId!=null)return "row:"+String(row.sourceRowId);if(row&&row.sourceSnapshotId!=null&&row.rowIndex!=null)return "snapshot:"+String(row.sourceSnapshotId)+":row:"+String(row.rowIndex);return "";}
function deduplicate(rows){const seen=new Map(),out=[],duplicates=[];for(const row of rows||[]){const key=identity(row);if(key&&seen.has(key)){duplicates.push({key,keptIndex:seen.get(key),duplicate:row});continue;}if(key)seen.set(key,out.length);out.push({...row});}return {rows:out,duplicates,removed:duplicates.length,policy:"Only rows with explicit stable source identity are deduplicated; ambiguous identical attempts are preserved."};}
root.CUDedupEngine=Object.freeze({identity,deduplicate,version:"1.1.0"});
})(typeof window!=="undefined"?window:globalThis);
