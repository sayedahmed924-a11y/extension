(function(root){
"use strict";
function audit(snapshot,analysis){const layout=root.CULayoutEngine?root.CULayoutEngine.analyze(snapshot):null;const completeness=root.CUCompletenessEngine?root.CUCompletenessEngine.audit(snapshot,layout,analysis):null;return {schema:"cu.advanced-audit.v1",layout:layout&&layout.summary,completeness,engines:{ocr:!!root.CUOCREngine,pdf:!!root.CUPDFEngine,layout:!!root.CULayoutEngine,completeness:!!root.CUCompletenessEngine,dedup:!!root.CUDedupEngine,normalization:!!root.CUNormalizationEngine,frameMerge:!!root.CUFrameMergeEngine}};}
root.CUAdvancedEngines=Object.freeze({audit,version:"1.0.0"});
})(typeof window!=="undefined"?window:globalThis);
