(function(root){"use strict";if(root.CUSemesterSequenceEngine)return;
const REGISTRATION=/بدايه\\s*قيد|registration\\s*start|registration\\s*date/i;
const CODE=/\\bcode\\b|كود|رمز/i;
function buildPlan(tables,helpers){
  const list=Array.from(tables||[]),getRows=helpers.getRows,getRowText=helpers.getRowText;
  const normalize=helpers.normalize,isCourseTable=helpers.isCourseTable;
  const descriptors=list.map((table,index)=>({table,index,rows:Array.from(getRows(table)||[])}));
  const flat=[];
  for(const d of descriptors)for(let rowIndex=0;rowIndex<d.rows.length;rowIndex++){
    const raw=getRowText(d.rows[rowIndex]),text=normalize(raw);
    flat.push({tableIndex:d.index,rowIndex,row:d.rows[rowIndex],text,raw});
  }
  // The last literal "بداية قيد" occurrence in page order is the sole anchor.
  let anchor=null;
  for(const item of flat)if(REGISTRATION.test(item.text))anchor=item;
  if(!anchor)return {rows:[],courseTables:[],anchor:null,verified:false,status:"registration-anchor-not-found",courseTableIndexes:[],candidateCourseTableIndexes:[]};

  // Track the academic stage independently; do not mix master's and PhD courses.
  let stage="master";
  const stageAtTable=new Map();
  for(const item of flat){
    if(item.text.includes("دكتوراه")||item.text.includes("phd"))stage="phd";
    else if(item.text.includes("ماجستير")||item.text.includes("master"))stage="master";
    if(item.rowIndex===0)stageAtTable.set(item.tableIndex,stage);
  }
  const candidates=descriptors.filter(d=>d.index>=anchor.tableIndex&&isCourseTable(d.table,d.rows));
  const codeStarts=[];
  for(const d of candidates){
    const startRow=d.rows.findIndex(r=>CODE.test(normalize(getRowText(r))));
    if(startRow>=0 && (d.index>anchor.tableIndex || startRow>anchor.rowIndex)){
      codeStarts.push({descriptor:d,startRow,stage:stageAtTable.get(d.index)||stage});
    }
  }
  // Each distinct following "كود" table starts the next course group.
  const selected=codeStarts.slice(0,2);
  const rows=[];
  rows.push({row:anchor.row,semester:"",role:"registration-anchor",tableIndex:anchor.tableIndex});
  selected.forEach((entry,i)=>{
    entry.descriptor.rows.forEach((row,rowIndex)=>{
      rows.push({row,semester:i===0?"first":"second",role:"course",tableIndex:entry.descriptor.index,...(rowIndex===0?{stage:entry.stage}:{}),groupStartRow:entry.startRow});
    });
  });
  return {
    rows,courseTables:selected.map(x=>x.descriptor.table),anchor,
    verified:selected.length===2,status:selected.length===2?"verified-two-course-groups":selected.length===1?"partial-one-course-group":"no-code-groups-after-registration",
    courseTableIndexes:selected.map(x=>x.descriptor.index),
    candidateCourseTableIndexes:candidates.map(x=>x.index),
    groups:selected.map((x,i)=>({semester:i===0?"first":"second",stage:x.stage,tableIndex:x.descriptor.index,startRow:x.startRow}))
  };
}
root.CUSemesterSequenceEngine=Object.freeze({buildPlan,version:"2.0.0"});
})(typeof window!=="undefined"?window:globalThis);
