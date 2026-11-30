"use strict";
const assert = require("node:assert/strict");
require("../engines/semester-sequence-engine.js");
const engine = globalThis.CUSemesterSequenceEngine;
const row = text => ({ text });
const table = (text, course=false) => ({ rows: text.map(row), course });
const helpers = {
  getRows: t => t.rows,
  getRowText: r => r.text,
  normalize: s => String(s).toLowerCase().replace(/ة/g,"ه"),
  parseDate: s => {
    const m=String(s).match(/(\d{4}\/\d{1,2}\/\d{1,2}|\d{1,2}\/\d{1,2}\/\d{4})/);
    return m ? m[0] : "";
  },
  isCourseTable: t => t.course
};
{
  const tables=[
    table(["بيانات القيد","بداية قيد 01/09/2024"]),
    table(["كود المادة اسم المقرر التقدير","مقرر أ"],true),
    table(["كود المادة اسم المقرر التقدير","مقرر ب"],true),
    table(["ملحوظات"])
  ];
  const p=engine.buildPlan(tables,helpers);
  assert.equal(p.verified,true);
  assert.deepEqual(p.courseTableIndexes,[1,2]);
  assert.equal(p.rows.find(x=>x.role==="course"&&x.row.text==="مقرر أ").semester,"first");
  assert.equal(p.rows.find(x=>x.role==="course"&&x.row.text==="مقرر ب").semester,"second");
}
{
  const tables=[
    table(["بداية قيد 01/09/2022"]),
    table(["كود مقرر تقدير","قديم"],true),
    table(["بداية قيد 01/09/2025"]),
    table(["كود مقرر تقدير","حديث 1"],true),
    table(["كود مقرر تقدير","حديث 2"],true)
  ];
  const p=engine.buildPlan(tables,helpers);
  assert.equal(p.verified,true);
  assert.deepEqual(p.courseTableIndexes,[3,4]);
}
{
  const p=engine.buildPlan([table(["كود مقرر تقدير","A"],true),table(["كود مقرر تقدير","B"],true)],helpers);
  assert.equal(p.status,"registration-anchor-not-found");
  assert.equal(p.verified,false);
  assert.ok(p.rows.every(x=>x.semester===""));
}
{
  const p=engine.buildPlan([table(["بداية قيد 01/09/2025"]),table(["كود مقرر تقدير","A"],true)],helpers);
  assert.equal(p.status,"partial-one-semester");
  assert.equal(p.rows.find(x=>x.role==="course").semester,"first");
}
console.log("semester-sequence-engine: 4 test groups passed");
