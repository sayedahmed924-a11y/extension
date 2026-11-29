(function(root){
"use strict";
const norm=s=>String(s||"").toLowerCase().replace(/[أإآ]/g,"ا").replace(/ة/g,"ه").replace(/ى/g,"ي").replace(/\\s+/g," ").trim();
function analyze(snapshot){const tables=[];for(const table of snapshot&&snapshot.tables||[]){const rows=table.rows||[];let headerIndex=-1,headers=[];for(let i=0;i<rows.length;i++){const cells=(rows[i].cells||[]).map(c=>norm(c.text));if(cells.some(x=>/كود|رمز|code/.test(x))&&cells.some(x=>/مقرر|ماده|subject|course/.test(x))){headerIndex=i;headers=cells;break;}}
 const columns={};headers.forEach((h,i)=>{if(/كود|رمز|code/.test(h))columns.code=i;else if(/مقرر|ماده|subject|course/.test(h))columns.subject=i;else if(/ساع|hour|credit/.test(h))columns.hours=i;else if(/تقدير|درج|grade|mark/.test(h))columns.grade=i;});
 const dataRows=rows.slice(headerIndex+1).filter(r=>(r.cells||[]).length>=3).map(r=>({rowIndex:r.rowIndex,cells:(r.cells||[]).map(c=>c.text),values:Object.fromEntries(Object.entries(columns).map(([k,i])=>[k,(r.cells[i]||{}).text||""]))}));tables.push({tableIndex:table.tableIndex,headerIndex,headers,columns,dataRows,unmappedColumns:headers.map((_,i)=>i).filter(i=>!Object.values(columns).includes(i))});}
 return {tables,summary:{tables:tables.length,recognizedTables:tables.filter(t=>t.headerIndex>=0).length,dataRows:tables.reduce((n,t)=>n+t.dataRows.length,0)}};}
root.CULayoutEngine=Object.freeze({analyze,version:"1.0.0"});
})(typeof window!=="undefined"?window:globalThis);
