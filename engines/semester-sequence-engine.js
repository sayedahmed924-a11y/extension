(function(root){"use strict";if(root.CUSemesterSequenceEngine)return;
const REGISTRATION=/بدايه\s*قيد|registration\s*start|registration\s*date/i;
const CODE=/\bcode\b|كود|رمز/i;
function buildPlan(tables,helpers){
 const list=Array.from(tables||[]),getRows=helpers.getRows,getRowText=helpers.getRowText;
 const normalize=helpers.normalize,isCourseTable=helpers.isCourseTable;
 const descriptors=list.map((table,index)=>({table,index,rows:Array.from(getRows(table)||[])}));
 const flat=[];
 for(const d of descriptors)for(let rowIndex=0;rowIndex<d.rows.length;rowIndex++){
  const raw=getRowText(d.rows[rowIndex]),text=normalize(raw);
  flat.push({tableIndex:d.index,rowIndex,row:d.rows[rowIndex],text,raw});
 }
 // Choose the final occurrence in page/DOM order, not the newest date.
 let anchor=null;
 for(const item of flat)if(REGISTRATION.test(item.text))anchor=item;
 if(!anchor)return {rows:[],courseTables:[],anchor:null,verified:false,status:"registration-anchor-not-found",courseTableIndexes:[],candidateCourseTableIndexes:[],groups:[]};

 const courseDescriptors=descriptors.filter(d=>isCourseTable(d.table,d.rows));
 const courseIndexes=new Set(courseDescriptors.map(d=>d.index));
 let stage="master";
 const stageAtTable=new Map();
 for(const item of flat){
  if(item.text.includes("دكتوراه")||item.text.includes("phd"))stage="phd";
  else if(item.text.includes("ماجستير")||item.text.includes("master"))stage="master";
  if(item.rowIndex===0)stageAtTable.set(item.tableIndex,stage);
 }
 // A group begins at each following course-header row containing the word "كود".
 const starts=flat.map((item,index)=>({...item,flatIndex:index,stage:stageAtTable.get(item.tableIndex)||stage}))
  .filter(item=>item.flatIndex>flat.findIndex(x=>x===anchor)&&courseIndexes.has(item.tableIndex)&&CODE.test(item.text));
 const selected=starts.slice(0,2),rows=[],groups=[];
 selected.forEach((start,i)=>{
  const next=selected[i+1]||starts[i+1];
  const end=next?next.flatIndex:flat.length;
  const groupRows=flat.slice(start.flatIndex,end).filter(item=>courseIndexes.has(item.tableIndex));
  groupRows.forEach((item,index)=>rows.push({
   row:item.row,semester:i===0?"first":"second",role:"course",tableIndex:item.tableIndex,
   ...(index===0?{stage:start.stage}:{}),groupStartRow:start.rowIndex
  }));
  groups.push({semester:i===0?"first":"second",stage:start.stage,tableIndex:start.tableIndex,startRow:start.rowIndex});
 });
 rows.unshift({row:anchor.row,semester:"",role:"registration-anchor",tableIndex:anchor.tableIndex});
 const usedIndexes=[...new Set(selected.map(x=>x.tableIndex))];
 return {
  rows,courseTables:usedIndexes.map(index=>descriptors[index].table),anchor,
  verified:selected.length===2,
  status:selected.length===2?"verified-two-course-groups":selected.length===1?"partial-one-course-group":"no-code-groups-after-registration",
  courseTableIndexes:usedIndexes,candidateCourseTableIndexes:courseDescriptors.map(d=>d.index),groups
 };
}
root.CUSemesterSequenceEngine=Object.freeze({buildPlan,version:"2.1.0"});
})(typeof window!=="undefined"?window:globalThis);
