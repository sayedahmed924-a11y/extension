(function(root){"use strict";if(root.CUSemanticEngine)return;
const N=()=>root.CUNormalizationEngine;
const aliases={
arName:["اسم الطالب","الاسم باللغة العربية","الاسم بالعربي","اسم الطالب بالعربية","اسم الدارس","الاسم الرباعي"],
enName:["اسم الطالب باللغة الانجليزية","الاسم باللغة الانجليزية","الاسم بالانجليزي","اسم جواز السفر","english student name","passport name"],
nationalId:["الرقم القومي","رقم قومي","الرقم الوطني","رقم الهوية","national id","national number"],
birthCountry:["دولة الميلاد","بلد الميلاد","محل الميلاد","مكان الميلاد","birth country","place of birth"],
dob:["تاريخ الميلاد","يوم الميلاد","birth date","date of birth"],
thesisArabic:["موضوع البحث باللغة العربية","موضوع الرسالة","عنوان الرسالة","عنوان البحث","arabic thesis title"],
thesisEnglish:["موضوع البحث باللغة الانجليزية","عنوان الرسالة بالانجليزية","thesis title in english","research title english"],
facultyApproval:["موافقة مجلس الكلية","قرار مجلس الكلية","تاريخ اعتماد الكلية","faculty approval"],
universityApproval:["موافقة رئيس الجامعة","قرار مجلس الجامعة","تاريخ اعتماد الجامعة","university approval"],
masterHeader:["ماجستير","درجة الماجستير","master of science","msc"],
phdHeader:["دكتوراه","درجة الدكتوراه","doctor of philosophy","phd"],
gpa:["المعدل التراكمي","المعدل التراكمى العام","المعدل","gpa","grade point average"],
registrationDate:["بداية قيد","تاريخ القيد","تاريخ التسجيل","registration date"],
semester1:["الترم الاول","الفصل الدراسي الاول","الفصل الاول","first semester","semester 1"],
semester2:["الترم الثاني","الفصل الدراسي الثاني","الفصل الثاني","second semester","semester 2"],
columnCode:["كود المقرر","رمز المقرر","كود المادة","course code"],
columnSubject:["اسم المقرر","اسم المادة","المقرر الدراسي","course title","course subject"],
columnHours:["الساعات المعتمدة","عدد الساعات","credit hours"],
columnGrade:["التقدير","الدرجة","grade","mark"]
};
function classify(text,context){const n=N();if(!n)return {type:"",confidence:0,sources:[]};const s=n.normalize(text);let best={type:"",confidence:0,sources:[]};for(const [type,phrases] of Object.entries(aliases)){let score=0;for(const phrase of phrases){const p=n.normalize(phrase);if(s===p){score=Math.max(score,0.99);continue;}if(s.includes(p)||p.includes(s)){score=Math.max(score,Math.min(0.94,p.length/Math.max(s.length,p.length)+0.25));continue;}score=Math.max(score,n.similarity(s,p)*0.86);}if(score>best.confidence)best={type,confidence:score,sources:["semantic-alias"]};}
const tag=(context&&context.tag||"").toLowerCase();if(tag==="th"||context&&context.scope==="col"){const t=String(text||"");if(/كود|رمز|code/i.test(t))best={type:"columnCode",confidence:Math.max(best.confidence,.92),sources:["table-header"]};else if(/مقرر|مادة|subject|course/i.test(t))best={type:"columnSubject",confidence:Math.max(best.confidence,.92),sources:["table-header"]};else if(/ساع|hour/i.test(t))best={type:"columnHours",confidence:Math.max(best.confidence,.92),sources:["table-header"]};else if(/تقدير|درجة|grade|mark/i.test(t))best={type:"columnGrade",confidence:Math.max(best.confidence,.92),sources:["table-header"]};}
if(best.confidence<.58)return {type:"",confidence:best.confidence,sources:[]};return best;}
root.CUSemanticEngine=Object.freeze({classify,aliases,version:"1.0.0"});
})(typeof window!=="undefined"?window:globalThis);