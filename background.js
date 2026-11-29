"use strict";
importScripts("reconcile-engine.js");

let commitQueue = Promise.resolve();

function openEvidenceDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("CUAcademicEvidence", 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains("snapshots")) db.createObjectStore("snapshots", { keyPath: "key" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function saveSnapshots(snapshots) {
  if (!snapshots || !snapshots.length) return 0;
  const db = await openEvidenceDb();
  await new Promise((resolve, reject) => {
    const tx = db.transaction("snapshots", "readwrite");
    const store = tx.objectStore("snapshots");
    snapshots.forEach((snapshot, index) => {
      const key = (snapshot.url || "unknown") + "#" + (snapshot.frameKey || "frame-" + index);
      store.put({ ...snapshot, key, savedAt: new Date().toISOString() });
    });
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error("Evidence transaction aborted"));
  });
  db.close();
  return snapshots.length;
}

async function commitExtraction(request) {
  const state = await chrome.storage.local.get(["cuStudentRecord"]);
  let record = state.cuStudentRecord || {};
  for (const patch of request.patches || []) {
    const sameId = patch.personal?.nationalId && record.personal?.nationalId &&
      patch.personal.nationalId === record.personal.nationalId;
    const differentId = patch.personal?.nationalId && record.personal?.nationalId && !sameId;
    const clean = value => String(value || "").toLowerCase().replace(/[أإآ]/g,"ا").replace(/ة/g,"ه").replace(/ى/g,"ي").replace(/\s+/g,"");
    const newName = clean(patch.studentName), oldName = clean(record.studentName);
    const differentName = !sameId && newName && oldName && newName !== oldName;
    if (differentId || differentName) record = {};
    record = self.CUReconcileEngine.mergeRecord(record, patch);
  }
  await chrome.storage.local.set({ cuStudentRecord: record });
  const savedEvidence = await saveSnapshots(request.snapshots || []);
  return { status: "success", patches: (request.patches || []).length, snapshots: savedEvidence };
}

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (!request || request.action !== "CU_COMMIT_EXTRACTION") return false;
  const job = commitQueue.catch(() => {}).then(() => commitExtraction(request));
  commitQueue = job.catch(() => {});
  job.then(sendResponse, error => {
    sendResponse({ status: "error", message: String(error && error.message || error) });
  });
  return true;
});
