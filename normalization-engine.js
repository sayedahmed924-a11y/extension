(function(root){
"use strict";
const digitMap={"٠":"0","١":"1","٢":"2","٣":"3","٤":"4","٥":"5","٦":"6","٧":"7","٨":"8","٩":"9","۰":"0","۱":"1","۲":"2","۳":"3","۴":"4","۵":"5","۶":"6","۷":"7","۸":"8","۹":"9"};
const countries={"مصر":"Egypt","جمهورية مصر العربية":"Egypt","السعودية":"Saudi Arabia","المملكة العربية السعودية":"Saudi Arabia","الامارات":"United Arab Emirates","الإمارات":"United Arab Emirates","السودان":"Sudan","الأردن":"Jordan","الاردن":"Jordan","الكويت":"Kuwait","العراق":"Iraq","ليبيا":"Libya","سوريا":"Syria","اليمن":"Yemen"};
function digits(v){return String(v==null?"":v).replace(/[٠-٩۰-۹]/g,c=>digitMap[c]);}
function normalizeDate(v){const s=digits(v).trim().replace(/[.\\-]/g,"/");const m=s.match(/^(\\d{1,2})\\/(\\d{1,2})\\/(\\d{4})$/);if(!m)return s;return [m[3],m[2].padStart(2,"0"),m[1].padStart(2,"0")].join("-");}
function countryEnglish(v){const s=String(v||"").trim();return countries[s]||s;}
function normalizeRecord(record){const out={...(record||{})};if(out.personal){out.personal={...out.personal};for(const k of ["dob","birthDate","registrationDate"])if(out.personal[k])out.personal[k]=normalizeDate(out.personal[k]);if(out.personal.birthCountry)out.personal.birthCountryEn=countryEnglish(out.personal.birthCountry);}for(const k of ["masterRegDate","phdRegDate"])if(out[k])out[k]=normalizeDate(out[k]);return out;}
root.CUNormalizationEngine=Object.freeze({digits,normalizeDate,countryEnglish,normalizeRecord,version:"1.0.0"});
})(typeof window!=="undefined"?window:globalThis);
