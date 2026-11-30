"use strict";
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");

const source = fs.readFileSync(path.join(__dirname, "..", "content.js"), "utf8");

// The core classifier must not delegate its decision to optional AI engines.
const classifier = source.match(/const classifyAcademic = \\(.*?\\n  \\};/s);
assert.ok(classifier, "core classifier exists");
assert.match(classifier[0], /type: ""/);
assert.doesNotMatch(classifier[0], /CUFieldNeural|CUEnsembleEngine|CUIntelligentFieldEngine|CUSemanticEngine/);

// AI ranking, table remapping and validation must not change accepted source values.
assert.doesNotMatch(source, /CUFieldNeural\\?\\.rank/);
assert.doesNotMatch(source, /CUTableIntelligence\\?\\.mapHeaders/);
assert.doesNotMatch(source, /delete patch\\.personal\\[key\\]/);
assert.match(source, /AI validation is advisory-only/);

// The required registration-anchored semester planner remains in the core path.
assert.match(source, /CUSemesterSequenceEngine\\?\\.buildPlan/);
assert.match(source, /بداية\\\\s\\*قيد/);

console.log("PASS: auxiliary engines cannot alter deterministic core extraction.");
