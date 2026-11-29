/* Run with: node tests/neural-engine.test.js */
"use strict";
const assert = require("node:assert/strict");
require("../neural-engine.js");
const engine = globalThis.CUFieldNeural;
assert.ok(engine, "neural engine must load");

const academicCases = [
  ["ماجستير - هندسة مدنية - كلية الهندسة", "masterHeader"],
  ["دكتوراه - هندسة كهربائية - كلية الهندسة", "phdHeader"],
  ["المعدل التراكمي العام 3.45", "gpa"],
  ["بداية قيد ٢٠٢٤/١٠/٠١", "registrationDate"],
  ["الفصل الدراسي الأول", "semester1"],
  ["الفصل الدراسي الثاني", "semester2"],
  ["كود المقرر", "columnCode"],
  ["اسم المقرر", "columnSubject"],
  ["الساعات المعتمدة", "columnHours"],
  ["التقدير", "columnGrade"],
  ["عام 601 منهجية البحث العلمي 3.0 جيد جدا", "courseRow"],
  ["MTH 601 Advanced Mathematics 3 A", "courseRow"],
  ["موضوع الرسالة باللغة العربية", "thesisArabic"],
  ["موضوع الرسالة باللغة الإنجليزية", "thesisEnglish"],
  ["موافقة مجلس الكلية بتاريخ 2024/06/10", "facultyApproval"],
  ["موافقة رئيس الجامعة بتاريخ 2024/08/01", "universityApproval"]
];
for (const [text, expected] of academicCases) {
  const result = engine.classifyAcademicText(text);
  assert.equal(result.type, expected, text + " should classify as " + expected);
  assert.ok(result.confidence >= 0.58, text + " should exceed confidence threshold");
}

const controls = [
  { id: "txtArName", name: "arName", type: "text", tagName: "INPUT", value: "محمد أحمد علي" },
  { id: "txtEnName", name: "enName", type: "text", tagName: "INPUT", value: "Mohamed Ahmed Ali" },
  { id: "txtNationalId", name: "nationalId", type: "text", tagName: "INPUT", value: "29501011234567" },
  { id: "ddlCountry", name: "birthCountry", type: "select-one", tagName: "SELECT", value: "مصر" }
];
const labels = new Map([
  [controls[0], "الاسم باللغة العربية"],
  [controls[1], "الاسم باللغة الإنجليزية"],
  [controls[2], "الرقم القومي"],
  [controls[3], "دولة الميلاد"]
]);
const ranked = engine.rank(controls, el => labels.get(el));
for (const key of ["arName", "enName", "nationalId", "birthCountry"]) {
  assert.ok(ranked.fields[key], "must rank " + key);
  assert.ok(ranked.fields[key].confidence >= 0.5, key + " must pass confidence gate");
}
console.log("Neural engine tests passed: " + academicCases.length + " academic labels + 4 personal fields.");
