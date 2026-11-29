"use strict";
const assert = require("node:assert/strict");
require("../neural-engine.js");
require("../ensemble-engine.js");
require("../capture-engine.js");
require("../reconcile-engine.js");

const ensemble = globalThis.CUEnsembleEngine;
const cases = [
  ["الفصل الدراسي الأول", "semester1"],
  ["الفصل الدراسي الثاني", "semester2"],
  ["كود المقرر", "courseCode"],
  ["اسم المقرر", "courseSubject"],
  ["الساعات المعتمدة", "creditHours"],
  ["التقدير", "grade"],
  ["المعدل التراكمي العام 3.45", "gpa"],
  ["بداية قيد 2024/10/01", "registrationDate"],
  ["موافقة مجلس الكلية 2024/06/10", "facultyApproval"]
];
for (const [text, expected] of cases) {
  assert.equal(ensemble.classify(text).type, expected, "ensemble should classify: " + text);
}

const oldRecord = {
  personal: { arName: "أحمد" },
  masterCourses: [{ code: "M101", subject: "رياضيات", hours: "3", grade: "F", rowIndex: 2 }]
};
const merged = globalThis.CUReconcileEngine.mergeRecord(oldRecord, {
  personal: { enName: "Ahmed", arName: "أحمد محمد" },
  hasTranscript: true,
  masterCourses: [
    { code: "M101", subject: "رياضيات", hours: "3", grade: "A", rowIndex: 2 },
    { code: "M101", subject: "رياضيات", hours: "3", grade: "B", rowIndex: 3 }
  ]
});
assert.equal(merged.personal.arName, "أحمد", "existing non-empty fields must survive");
assert.equal(merged.personal.enName, "Ahmed", "new non-empty fields must be added");
assert.equal(merged.masterCourses.length, 3, "repeated attempts must not be collapsed");
assert.ok(merged.extractionConflicts, "conflicting values must be recorded, not silently overwritten");

const row = { cells: [
  { tagName: "TD", textContent: "كود المقرر", colSpan: 1, rowSpan: 1, getAttribute: () => "" },
  { tagName: "TD", textContent: "اسم المادة", colSpan: 1, rowSpan: 1, getAttribute: () => "" }
], textContent: "كود المقرر اسم المادة", parentElement: { tagName: "TBODY" } };
const table = { id: "transcript", className: "", caption: null, rows: [row], querySelectorAll: () => [row] };
const doc = {
  body: { textContent: "بيانات ظاهرة وبيانات مخفية", innerText: "بيانات ظاهرة" },
  querySelectorAll: selector => selector === "table" ? [table] : [],
  location: { href: "https://gchreg.eng.cu.edu.eg/student" },
  title: "Student record",
  documentElement: { lang: "ar" }
};
const snapshot = globalThis.CUCaptureEngine.capture(doc);
assert.equal(snapshot.bodyText, "بيانات ظاهرة وبيانات مخفية", "raw text capture must include hidden DOM text");
assert.equal(snapshot.tables[0].rows[0].cells.length, 2, "table cells must be preserved");
assert.equal(snapshot.counts.cells, 2, "capture audit must count every cell");

console.log("Multi-engine regression tests passed: " + cases.length + " classifications, lossless merge and raw DOM capture.");
