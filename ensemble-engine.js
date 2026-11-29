(function(root){
"use strict";
const norm=s=>String(s||"").toLowerCase().replace(/[أإآ]/g,"ا").replace(/ة/g,"ه").replace(/ى/g,"ي").replace(/[\u064B-\u065Fـ]/g,"").replace(/[^\w\u0600-\u06FF]+/g," ").trim();
const rules=[
 ["arName",/(الاسم.*عربي|اسم الطالب|الاسم باللغة العربية|arabic name)/i],
 ["enName",/(الاسم.*انجليزي|اسم الطالب بالانجليزية|english name|passport name)/i],
 ["nationalId",/(الرقم القومي|رقم قومي|national id|national number|رقم الهوية)/i],
 ["birthCountry",/(دولة.*الميلاد|محل الميلاد|بلد الميلاد|birth country|place of birth)/i],
 ["gpa",/(المعدل التراكمي|المعدل التراكمى|gpa|grade point average)/i],
 ["registrationDate",/(بداية قيد|تاريخ القيد|تاريخ التسجيل|registration date)/i],
 ["semester1",/(الترم الاول|الفصل الدراسي الاول|الفصل الاول|first semester|semester 1)/i],
 ["semester2",/(الترم الثاني|الفصل الدراسي الثاني|الفصل الثاني|second semester|semester 2)/i],
 ["courseCode",/(كود المقرر|رمز المقرر|course code|course id)/i],
 ["courseSubject",/(اسم المقرر|اسم المادة|المادة|المقرر الدراسي|course title|course subject)/i],
 ["creditHours",/(الساعات المعتمدة|عدد الساعات|credit hours)/i],
 ["grade",/(التقدير|الدرجة|grade|mark)/i],
 ["thesisArabic",/(موضوع الرسالة.*عربي|عنوان الرسالة.*عربي|موضوع البحث.*عربي|arabic thesis)/i],
 ["thesisEnglish",/(موضوع الرسالة.*انجليزي|عنوان الرسالة.*انجليزي|thesis title.*english|english research title)/i],
 ["facultyApproval",/(موافقة مجلس الكلية|موافقة الكلية|faculty approval)/i],
 ["universityApproval",/(موافقة رئيس الجامعة|مجلس الجامعة|university approval)/i]
];
function classify(text,context){
 const s=String(text||""), n=norm(s), votes=new Map();
 const add=(type,weight,source)=>{const v=votes.get(type)||{score:0,sources:[]};v.score+=weight;v.sources.push(source);votes.set(type,v);};
 for(const [type,re] of rules)if(re.test(s)||re.test(n))add(type,.56,"lexical");
 const neural=root.CUFieldNeural&&root.CUFieldNeural.classifyAcademicText(s);
 if(neural&&neural.type)add(neural.type,Math.min(.34,neural.confidence*.34),"neural");
 const ctx=context||{};
 if(ctx.tag==="th"||ctx.scope==="col") {
  if(/كود|رمز|code/i.test(s))add("courseCode",.3,"table-header");
  if(/مقرر|مادة|subject|course/i.test(s))add("courseSubject",.3,"table-header");
  if(/ساع|hour/i.test(s))add("creditHours",.3,"table-header");
  if(/تقدير|درجة|grade|mark/i.test(s))add("grade",.3,"table-header");
 }
 const sorted=[...votes.entries()].map(([type,v])=>({type,score:Math.min(1,v.score),sources:v.sources})).sort((a,b)=>b.score-a.score);
 const top=sorted[0], second=sorted[1];
 return {type:top&&top.score>=.55&&(!second||top.score-second.score>=.08)?top.type:"",confidence:top?top.score:0,alternatives:sorted.slice(1,4),sources:top?top.sources:[]};
}
function analyze(snapshot){
 if(!snapshot)return null;
 const rows=[];
 for(const table of snapshot.tables||[])for(const row of table.rows||[]){
  const header=row.cells.some(c=>/^(th)$/.test(c.tag)||/col/i.test(c.scope||""));
  rows.push({tableIndex:table.tableIndex,rowIndex:row.rowIndex,text:row.text,cells:row.cells.map(c=>c.text),classification:classify(row.text,{tag:header?"th":"td"})});
 }
 const candidates={};
 for(const control of snapshot.controls||[]){
  const label=[control.ariaLabel,control.placeholder,control.title,control.name,control.id].join(" ");
  const c=classify(label);
  if(c.type&&control.value)candidates[c.type]=candidates[c.type]||[];
  if(c.type&&control.value)candidates[c.type].push({value:control.value,confidence:c.confidence,source:"control",id:control.id,name:control.name});
 }
 return {schema:"cu.ensemble-analysis.v1",version:"1.0.0",rows,candidates,summary:{classifiedRows:rows.filter(r=>r.classification.type).length,unclassifiedRows:rows.filter(r=>!r.classification.type).length,candidateTypes:Object.keys(candidates)}};
}
root.CUEnsembleEngine=Object.freeze({classify,analyze,version:"1.0.0"});
})(typeof window!=="undefined"?window:globalThis);
