(function(root){
"use strict";
function studentKey(patch){const p=patch&&patch.personal||{};return String(p.nationalId||patch&&patch.studentName||patch&&patch.studentNameEn||"").trim().toLowerCase();}
function merge(snapshots,patches){const groups=new Map();for(const patch of patches||[]){const key=studentKey(patch);if(!key)continue;if(!groups.has(key))groups.set(key,{studentKey:key,patches:[],sources:[]});groups.get(key).patches.push(patch);}
 for(const snap of snapshots||[]){const key=String(snap.studentKey||"").trim().toLowerCase();if(key&&groups.has(key))groups.get(key).sources.push({url:snap.url,frameKey:snap.frameKey,capturedAt:snap.capturedAt});}
 return {groups:[...groups.values()],unassignedSnapshots:(snapshots||[]).filter(s=>!s.studentKey).length,unassignedPatches:(patches||[]).filter(p=>!studentKey(p)).length};}
root.CUFrameMergeEngine=Object.freeze({studentKey,merge,version:"1.0.0"});
})(typeof window!=="undefined"?window:globalThis);
