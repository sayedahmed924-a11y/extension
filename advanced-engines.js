(function(root){
"use strict";
function audit(snapshot,analysis){
 const layout=root.CULayoutEngine?root.CULayoutEngine.analyze(snapshot):null;
 const completeness=root.CUCompletenessEngine?root.CUCompletenessEngine.audit(snapshot,layout,analysis):null;
 const grids=snapshot&&snapshot.virtualGrids||[];
 const pagination=snapshot&&snapshot.pagination||null;
 const integrity=root.CUIntegrityEngine?root.CUIntegrityEngine.audit(snapshot,snapshot&&snapshot.deepDOM,grids,pagination):null;
 return {schema:"cu.advanced-audit.v2",layout:layout&&layout.summary,completeness,integrity,virtualGrids:grids.map(g=>({expectedRows:g.expectedRows,capturedRows:g.capturedRows,status:g.status})),pagination,engines:{layout:!!root.CULayoutEngine,completeness:!!root.CUCompletenessEngine,dedup:!!root.CUDedupEngine,normalization:!!root.CUNormalizationEngine,frameMerge:!!root.CUFrameMergeEngine,deepDOM:!!root.CUDeepDOMEngine,virtualGrid:!!root.CUVirtualGridEngine,pagination:!!root.CUPaginationEngine,multiState:!!root.CUMultiStateEngine,integrity:!!root.CUIntegrityEngine}};
}
root.CUAdvancedEngines=Object.freeze({audit,version:"1.1.0"});
})(typeof window!=="undefined"?window:globalThis);
