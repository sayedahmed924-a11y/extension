"use strict";
importScripts("reconcile-engine.js");
let commitQueue = Promise.resolve();
// Remove legacy broad DOM/API evidence databases from earlier builds.
chrome.runtime.onInstalled.addListener(() => {
  try {
    const request = indexedDB.deleteDatabase("CUAcademicEvidence");
    request.onerror = () => {};
    request.onblocked = () => {};
  } catch (e) {}
});

const PERSONAL_FIELDS = new Set(["arName","enName","nationalId","birthCountry","dob"]);
const TOP_FIELDS = new Set(["studentName","studentNameEn","hasTranscript","masterCourses","phdCourses","masterGpa","phdGpa","masterRegDate","phdRegDate","department","detectedLatestStage","thesis","personal"]);
const THESIS_FIELDS = new Set(["arThesis","enThesis","facultyApprovalDate","universityApprovalDate"]);
const COURSE_FIELDS = new Set(["code","subject","hours","grade","semester"]);
function pick(source, allowed) {
  const out = {};
  if (!source || typeof source !== "object" || Array.isArray(source)) return out;
  for (const key of allowed) if (source[key] !== undefined && source[key] !== null && source[key] !== "") out[key] = source[key];
  return out;
}
function sanitizePatch(input) {
  const patch = pick(input, TOP_FIELDS);
  if (input.personal) patch.personal = pick(input.personal, PERSONAL_FIELDS);
  if (input.thesis) patch.thesis = pick(input.thesis, THESIS_FIELDS);
  for (const key of ["masterCourses","phdCourses"]) if (Array.isArray(input[key])) patch[key] = input[key].filter(row => row && typeof row === "object").map(row => pick(row, COURSE_FIELDS));
  return patch;
}
async function commitExtraction(request) {
  const patches = (request.patches || []).map(sanitizePatch).filter(p => Object.keys(p).length);
  if (!patches.length) return {status:"empty",patches:0};
  const state = await chrome.storage.local.get(["cuStudentRecord"]);
  let record = state.cuStudentRecord || {};
  for (const patch of patches) {
    const sameId = patch.personal?.nationalId && record.personal?.nationalId && patch.personal.nationalId === record.personal.nationalId;
    const differentId = patch.personal?.nationalId && record.personal?.nationalId && !sameId;
    const clean = value => String(value || "").toLowerCase().replace(/[أإآ]/g,"ا").replace(/ة/g,"ه").replace(/ى/g,"ي").replace(/\s+/g,"");
    const newName = clean(patch.studentName), oldName = clean(record.studentName);
    const differentName = !sameId && newName && oldName && newName !== oldName;
    if (differentId || differentName) record = {};
    record = self.CUReconcileEngine.mergeRecord(record, patch);
  }
  await chrome.storage.local.set({cuStudentRecord:record});
  return {status:"success",patches:patches.length};
}
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (!request || request.action !== "CU_COMMIT_EXTRACTION") return false;
  const job = commitQueue.catch(() => {}).then(() => commitExtraction(request));
  commitQueue = job.catch(() => {});
  job.then(sendResponse, error => sendResponse({status:"error",message:String(error && error.message || error)}));
  return true;
});
