(function(root){
"use strict";
const clean=v=>String(v||"").replace(/\\s+/g," ").trim();
function scan(doc){const grids=Array.from(doc.querySelectorAll('[role="grid"],[role="treegrid"],[role="table"]'));return grids.map((grid,index)=>{const rows=Array.from(grid.querySelectorAll('[role="row"]')).map((row,rowIndex)=>({rowIndex,ariaIndex:typeof row.getAttribute==="function"?row.getAttribute("aria-rowindex"):null,cells:Array.from(row.querySelectorAll('[role="gridcell"],[role="columnheader"],[role="cell"]')).map(c=>clean(c.textContent)),text:clean(row.textContent)}));const count=Number(grid.getAttribute("aria-rowcount"))||null;const scroll=grid.closest('[style*="overflow"],.ag-body-viewport,.MuiDataGrid-virtualScroller')||grid;return {index,role:grid.getAttribute("role"),expectedRows:count,capturedRows:rows.length,rows,scrollHeight:scroll.scrollHeight||0,clientHeight:scroll.clientHeight||0,virtualized:!!(count&&count>rows.length||scroll.scrollHeight>scroll.clientHeight+8),status:count&&count>rows.length?"partial":"visible-window-only"};});}
root.CUVirtualGridEngine=Object.freeze({scan,version:"1.0.0"});
})(typeof window!=="undefined"?window:globalThis);
