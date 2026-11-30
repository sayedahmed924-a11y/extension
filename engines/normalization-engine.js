(function(root){"use strict";if(root.CUNormalizationEngine)return;
const digits="٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹";
function normalizeDigits(v){return String(v??"").replace(/[٠-٩۰-۹]/g,c=>String(digits.indexOf(c)%10));}
function normalize(v){return normalizeDigits(v).toLowerCase().replace(/[\u064B-\u065F\u0670ـ]/g,"").replace(/[أإآ]/g,"ا").replace(/ة/g,"ه").replace(/ى/g,"ي").replace(/[\u200e\u200f\u202a-\u202e]/g,"").replace(/[^\w\s\u0600-\u06ff]/gi," ").replace(/\s+/g," ").trim();}
function similarity(a,b){a=normalize(a);b=normalize(b);if(a===b)return 1;if(!a||!b)return 0;if(a.includes(b)||b.includes(a))return Math.min(a.length,b.length)/Math.max(a.length,b.length);const prev=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){let diagonal=prev[0];prev[0]=i;for(let j=1;j<=b.length;j++){const old=prev[j];prev[j]=Math.min(prev[j]+1,prev[j-1]+1,diagonal+(a[i-1]===b[j-1]?0:1));diagonal=old;}}return 1-prev[b.length]/Math.max(a.length,b.length);}
root.CUNormalizationEngine=Object.freeze({normalize,normalizeDigits,similarity,version:"1.0.0"});
})(typeof window!=="undefined"?window:globalThis);