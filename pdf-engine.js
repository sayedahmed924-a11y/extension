(function(root){
"use strict";
async function extract(input,options){
 const pdfjs=root.pdfjsLib||root["pdfjs-dist/build/pdf"];
 if(!pdfjs||typeof pdfjs.getDocument!=="function")throw new Error("PDFJS_NOT_AVAILABLE: load a local PDF.js build first");
 const task=pdfjs.getDocument({data:input, ...(options||{})});const pdf=await task.promise;const pages=[];
 for(let pageNo=1;pageNo<=pdf.numPages;pageNo++){const page=await pdf.getPage(pageNo);const content=await page.getTextContent();const items=content.items||[];pages.push({page:pageNo,text:items.map(x=>x.str||"").join(" "),items:items.map(x=>({text:x.str||"",transform:x.transform||[],width:x.width||0,height:x.height||0}))});}
 return {numPages:pdf.numPages,pages,text:pages.map(p=>p.text).join("\\n")};
}
root.CUPDFEngine=Object.freeze({extract,available:()=>!!(root.pdfjsLib&&root.pdfjsLib.getDocument),version:"1.0.0"});
})(typeof window!=="undefined"?window:globalThis);
