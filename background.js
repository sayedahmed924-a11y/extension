"use strict";
importScripts("reconcile-engine.js");

let commitQueue = Promise.resolve();

function openEvidenceDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("CUAcademicEvidence", 3);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains("snapshots")) db.createObjectStore("snapshots", { keyPath: "key" });
      const apiStore = db.objectStoreNames.contains("apiResponses") ? request.transaction.objectStore("apiResponses") : db.createObjectStore("apiResponses", { keyPath: "key" });
      if (!apiStore.indexNames.contains("capturedAt")) apiStore.createIndex("capturedAt", "capturedAt");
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

async function saveApiResponses(items) {
  const safe = (items || []).filter(x => x && typeof x.url === "string" && typeof x.body === "string" && x.body.length <= 200000).slice(-30);
  if (!safe.length) return 0;
  const db = await openEvidenceDb();
  await new Promise((resolve, reject) => {
    const tx = db.transaction("apiResponses", "readwrite");
    const store = tx.objectStore("apiResponses");
    safe.forEach((item, index) => store.put({ ...item, key: item.url + "#" + (item.capturedAt || Date.now()) + "#" + index, capturedAt: item.capturedAt || new Date().toISOString(), savedAt: new Date().toISOString() }));
    const countRequest = store.count();
    countRequest.onsuccess = () => {
      let excess = Math.max(0, countRequest.result - 500);
      if (!excess) return;
      const cursorRequest = store.index("capturedAt").openCursor();
      cursorRequest.onsuccess = () => {
        const cursor = cursorRequest.result;
        if (!cursor || !excess) return;
        cursor.delete();
        excess--;
        cursor.continue();
      };
    };
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error("API evidence transaction aborted"));
  });
  db.close();
  return safe.length;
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
  const savedApiResponses = await saveApiResponses(request.apiResponses || []);
  return { status: "success", patches: (request.patches || []).length, snapshots: savedEvidence, apiResponses: savedApiResponses };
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
