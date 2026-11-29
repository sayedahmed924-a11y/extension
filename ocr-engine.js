(function(root){
"use strict";
function recognize(source,options){
 const opts=options||{};const api=root.Tesseract;
 if(!api||typeof api.recognize!=="function")return Promise.reject(new Error("OCR_NOT_AVAILABLE: load a local Tesseract.js build first"));
 const language=opts.language||"ara+eng";
 return api.recognize(source,language,{logger:opts.logger}).then(result=>({text:result&&result.data?result.data.text||"":"",confidence:result&&result.data?result.data.confidence:null,words:result&&result.data?result.data.words||[]:[]}));
}
root.CUOCREngine=Object.freeze({recognize,available:()=>!!(root.Tesseract&&root.Tesseract.recognize),version:"1.0.0"});
})(typeof window!=="undefined"?window:globalThis);
