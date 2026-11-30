(function(root){"use strict";if(root.CUSemesterSequenceEngine)return;
function buildPlan(tables,helpers){
  const list=Array.from(tables||[]), getRows=helpers.getRows, getRowText=helpers.getRowText;
  const normalize=helpers.normalize, parseDate=helpers.parseDate, isCourseTable=helpers.isCourseTable;
  const descriptors=list.map((table,index)=>({table,index,rows:Array.from(getRows(table)||[])}));
  const markers=[];
  for(const d of descriptors)for(let rowIndex=0;rowIndex<d.rows.length;rowIndex++){
    const text=getRowText(d.rows[rowIndex]), n=normalize(text);
    if(/بدايه\s*القيد|بدايه\s*قيد|بداية\s*القيد|بداية\s*قيد|تاريخ\s*القيد|registration\s*start|registration\s*date/i.test(n)){
      const dateText=parseDate(text);
      markers.push({tableIndex:d.index,rowIndex,dateText,ordinal:markers.length});
    }
  }
  let anchor=null;
  const dated=markers.filter(m=>m.dateText&&toTime(m.dateText)>0);
  if(dated.length){
    dated.sort((a,b)=>toTime(a.dateText)-toTime(b.dateText)||a.tableIndex-b.tableIndex||a.rowIndex-b.rowIndex);
    anchor=dated[dated.length-1];
  }else if(markers.length){
    anchor=markers[markers.length-1];
  }
  const courseDescriptors=descriptors.filter(d=>isCourseTable(d.table,d.rows));
  let selected=[], rows=[], verified=false, status="registration-anchor-not-found";
  if(anchor){
    const after=courseDescriptors.filter(d=>d.index>anchor.tableIndex);
    selected=after.slice(0,2);
    if(selected.length){
      rows.push({row:descriptors[anchor.tableIndex].rows[anchor.rowIndex],semester:"",role:"registration-anchor"});
      selected.forEach((d,i)=>d.rows.forEach(row=>rows.push({row,semester:i===0?"first":"second",role:"course",tableIndex:d.index})));
      verified=selected.length===2;
      status=selected.length===2?"verified-two-semesters":"partial-one-semester";
    }else status="no-course-tables-after-registration";
  }
  if(!anchor){
    // Keep course extraction possible, but do not fabricate first/second-semester labels.
    courseDescriptors.forEach(d=>d.rows.forEach(row=>rows.push({row,semester:"",role:"course",tableIndex:d.index})));
  }
  return {rows,courseTables:(anchor?selected:courseDescriptors).map(d=>d.table),anchor,verified,status,courseTableIndexes:(anchor?selected:courseDescriptors).map(d=>d.index),candidateCourseTableIndexes:courseDescriptors.map(d=>d.index)};
}
function toTime(value){
  const s=String(value||"").trim(), iso=s.match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})$/);
  let y,m,d;
  if(iso){y=+iso[1];m=+iso[2];d=+iso[3];}
  else{const a=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);if(!a)return 0;d=+a[1];m=+a[2];y=+a[3];}
  if(m<1||m>12||d<1||d>31)return 0;
  const t=Date.UTC(y,m-1,d);const dt=new Date(t);
  return dt.getUTCFullYear()===y&&dt.getUTCMonth()===m-1&&dt.getUTCDate()===d?t:0;
}
root.CUSemesterSequenceEngine=Object.freeze({buildPlan,version:"1.0.0"});
})(typeof window!=="undefined"?window:globalThis);
