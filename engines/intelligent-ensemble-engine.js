(function(root){"use strict";if(root.CUIntelligentFieldEngine)return;
function classify(text,context){const votes=new Map();const add=(r,weight,source)=>{if(!r||!r.type)return;const v=votes.get(r.type)||{score:0,sources:[]};v.score+=Math.max(0,Math.min(1,r.confidence||0))*weight;v.sources.push(source);votes.set(r.type,v);};
try{add(root.CUSemanticEngine&&root.CUSemanticEngine.classify(text,context),.62,"semantic");}catch(e){}
try{add(root.CUEnsembleEngine&&root.CUEnsembleEngine.classify(text,context),.28,"rules-ensemble");}catch(e){}
try{add(root.CUFieldNeural&&root.CUFieldNeural.classifyAcademicText(text),.10,"local-mlp");}catch(e){}
const sorted=Array.from(votes.entries()).map(([type,v])=>({type,confidence:Math.min(1,v.score),sources:v.sources})).sort((a,b)=>b.confidence-a.confidence);const top=sorted[0],next=sorted[1];if(!top||top.confidence<.48||next&&top.confidence-next.confidence<.06)return {type:"",confidence:top?top.confidence:0,sources:[],alternatives:sorted.slice(0,3)};return {type:top.type,confidence:top.confidence,sources:top.sources,alternatives:sorted.slice(1,4)};}
root.CUIntelligentFieldEngine=Object.freeze({classify,version:"1.0.0"});
})(typeof window!=="undefined"?window:globalThis);