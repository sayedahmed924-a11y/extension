"use strict";
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const source = fs.readFileSync(path.join(__dirname, "..", "content.js"), "utf8");

const start = source.indexOf("const classifyAcademic =");
const end = source.indexOf("// قراءة النص", start);
assert.ok(start >= 0 && end > start, "academic classifier exists");
const classifier = source.slice(start, end);
assert.match(classifier, /core-rules/);
assert.match(classifier, /ai-fallback/);
assert.match(classifier, /confidence >= 0\.55/);
assert.match(classifier, /confidence >= 0\.65/);

assert.match(source, /if \(!p\.arName && fields\.arName/);
assert.match(source, /if \(!p\.enName && fields\.enName/);
assert.match(source, /if \(!p\.nationalId && fields\.nationalId/);
assert.match(source, /if \(!p\.birthCountry && fields\.birthCountry/);
assert.match(source, /CUSemesterSequenceEngine\?\.buildPlan/);
assert.doesNotMatch(source, /delete patch\.personal\[key\]/);

console.log("PASS: AI is used only as fallback for missing core extraction.");
