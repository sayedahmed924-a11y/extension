"use strict";
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const source = fs.readFileSync(path.join(__dirname, "..", "content.js"), "utf8");

const start = source.indexOf("const classifyAcademic =");
const end = source.indexOf(";", start);
assert.ok(start >= 0 && end > start, "core classifier exists");
const classifier = source.slice(start, end);
assert.match(classifier, /type: ""/);
assert.doesNotMatch(classifier, /CUFieldNeural|CUEnsembleEngine|CUIntelligentFieldEngine|CUSemanticEngine/);

assert.doesNotMatch(source, /CUFieldNeural\?\.rank/);
assert.doesNotMatch(source, /CUTableIntelligence\?\.mapHeaders/);
assert.doesNotMatch(source, /delete patch\.personal\[key\]/);
assert.match(source, /AI validation is advisory-only/);
assert.match(source, /CUSemesterSequenceEngine\?\.buildPlan/);
assert.match(source, /بداية\\s\*قيد/);

console.log("PASS: auxiliary engines cannot alter deterministic core extraction.");
