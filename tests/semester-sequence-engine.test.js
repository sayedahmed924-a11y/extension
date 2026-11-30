"use strict";
const assert=require("node:assert/strict");
require("../engines/semester-sequence-engine.js");
const engine=globalThis.CUSemesterSequenceEngine;
const row=text=>({text});
const table=(text,course=false)=>({rows:text.map(row),course});
const helpers={
 getRows:t=>t.rows,getRowText:r=>r.text,
 normalize:s=>String(s).toLowerCase().replace(/ة/g,"ه"),
 isCourseTable:t=>t.course
};
{
 const p=engine.buildPlan([
  table(["بداية قيد قديمة"]),
  table(["كود المادة اسم المقرر التقدير","مقرر قديم"],true),
  table(["بداية قيد أحدث"]),
  table(["كود المادة اسم المقرر التقدير","مقرر ترم أول"],true),
  table(["كود المادة اسم المقرر التقدير","مقرر ترم ثان"],true)
 ],helpers);
 assert.equal(p.anchor.raw,"بداية قيد أحدث");
 assert.deepEqual(p.courseTableIndexes,[3,4]);
 assert.equal(p.rows.find(x=>x.row.text==="مقرر ترم أول").semester,"first");
 assert.equal(p.rows.find(x=>x.row.text==="مقرر ترم ثان").semester,"second");
}
{
 const p=engine.buildPlan([
  table(["بداية قيد واحدة"]),
  table(["كود المادة","مادة أ"],true),
  table(["كود المادة","مادة ب"],true)
 ],helpers);
 assert.equal(p.verified,true);
 assert.deepEqual(p.courseTableIndexes,[1,2]);
}
{
 const p=engine.buildPlan([
  table(["بداية قيد"]),
  table(["ماجستير"]),
  table(["كود المادة","ماجستير 1"],true),
  table(["كود المادة","ماجستير 2"],true),
  table(["دكتوراه"]),
  table(["كود المادة","دكتوراه 1"],true),
  table(["كود المادة","دكتوراه 2"],true)
 ],helpers);
 assert.equal(p.groups[0].stage,"master");
 assert.equal(p.groups[1].stage,"master");
}
{
 const p=engine.buildPlan([table(["كود المادة"],true)],helpers);
 assert.equal(p.status,"registration-anchor-not-found");
}

{
 const shared=table([
  "بداية قيد",
  "كود المادة اسم المقرر التقدير",
  "مقرر أول",
  "كود المادة اسم المقرر التقدير",
  "مقرر ثان"
 ],true);
 const p=engine.buildPlan([shared],helpers);
 assert.equal(p.verified,true);
 assert.equal(p.groups.length,2);
 assert.equal(p.rows.find(x=>x.row.text==="مقرر أول").semester,"first");
 assert.equal(p.rows.find(x=>x.row.text==="مقرر ثان").semester,"second");
}
console.log("semester-sequence-engine: 5 test groups passed");
