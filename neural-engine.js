/* Neural field ranker - compact, offline, weakly-supervised MLP.
 * It ranks DOM controls using labels, attributes and value-shape features.
 * Existing deterministic extraction remains the fallback and source of truth.
 */
(function (root) {
  "use strict";
  if (root.CUFieldNeural) return;

  const CLASSES = ["arName", "enName", "nationalId", "birthCountry"];
  const INPUTS = 14, HIDDEN = 9, OUTPUTS = CLASSES.length;
  const clamp = (v) => Math.max(-1, Math.min(1, v));
  const normalize = (s) => String(s || "").toLowerCase()
    .replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي")
    .replace(/[\u064B-\u065F\u0670ـ]/g, "").replace(/\s+/g, " ").trim();

  function features(el, label, value) {
    const id = normalize((el.id || "") + " " + (el.name || ""));
    const l = normalize(label), v = normalize(value);
    const type = (el.type || el.tagName || "").toLowerCase();
    return [
      /اسم.*عربي|الاسم.*عربي|اسم الطالب/.test(l) ? 1 : 0,
      /arabic|arname|studentnamear/.test(id) ? 1 : 0,
      /اسم.*انجليزي|الاسم.*انجليزي|جواز السفر/.test(l) ? 1 : 0,
      /english|enname|studentnameen|passport/.test(id) ? 1 : 0,
      /رقم قومي|الرقم القومي|national id/.test(l) ? 1 : 0,
      /national.?id|nid|idno|nationalnumber/.test(id) ? 1 : 0,
      /دوله|محافظه الميلاد|بلد الميلاد|country|birthplace/.test(l + " " + id) ? 1 : 0,
      /[\u0600-\u06FF]/.test(value) ? 1 : 0,
      /^[a-z\s.'-]{3,}$/i.test(value) ? 1 : 0,
      /[23][0-9]{13}/.test(value) ? 1 : 0,
      type === "select" ? 1 : 0,
      type === "text" || type === "textarea" ? 1 : 0,
      Math.min(String(value || "").length / 40, 1),
      /birth|ميلاد|الجنسية/.test(id + " " + l) ? 1 : 0
    ].map(clamp);
  }

  function seedLabel(el, label, value) {
    const id = normalize((el.id || "") + " " + (el.name || ""));
    const l = normalize(label), v = normalize(value);
    if (/[23][0-9]{13}/.test(value) || /رقم قومي|الرقم القومي|national id/.test(l) || /national.?id|nid|idno/.test(id)) return 2;
    if (/دوله|محافظه الميلاد|بلد الميلاد|country|birthplace/.test(l + " " + id)) return 3;
    if (/اسم.*انجليزي|الاسم.*انجليزي|جواز السفر/.test(l) || /english|enname|studentnameen|passport/.test(id)) return 1;
    if (/اسم.*عربي|الاسم.*عربي|اسم الطالب/.test(l) || /arabic|arname|studentnamear/.test(id)) return 0;
    return -1;
  }

  function makeNetwork() {
    let seed = 918273;
    const rand = () => { seed = (seed * 16807) % 2147483647; return (seed / 1073741823.5) - 1; };
    return {
      w1: Array.from({ length: INPUTS }, () => Array.from({ length: HIDDEN }, () => rand() * 0.12)),
      b1: Array(HIDDEN).fill(0),
      w2: Array.from({ length: HIDDEN }, () => Array.from({ length: OUTPUTS }, () => rand() * 0.12)),
      b2: Array(OUTPUTS).fill(0)
    };
  }
  let net = makeNetwork();
  let trainedSamples = 0;
  let lastTrainingSignature = "";

  function forward(x) {
    const h = net.b1.map((b, j) => Math.tanh(b + x.reduce((s, v, i) => s + v * net.w1[i][j], 0)));
    const z = net.b2.map((b, k) => b + h.reduce((s, v, j) => s + v * net.w2[j][k], 0));
    const max = Math.max(...z), ex = z.map(v => Math.exp(v - max)), sum = ex.reduce((a,b) => a+b, 0);
    return { h, p: ex.map(v => v / sum) };
  }

  function train(x, target) {
    const { h, p } = forward(x), rate = 0.09;
    const dz = p.map((v, i) => v - (i === target ? 1 : 0));
    const oldW2 = net.w2.map(row => row.slice());
    for (let j = 0; j < HIDDEN; j++) {
      for (let k = 0; k < OUTPUTS; k++) net.w2[j][k] -= rate * h[j] * dz[k];
    }
    for (let k = 0; k < OUTPUTS; k++) net.b2[k] -= rate * dz[k];
    for (let j = 0; j < HIDDEN; j++) {
      const dh = (1 - h[j] * h[j]) * dz.reduce((s, d, k) => s + d * oldW2[j][k], 0);
      for (let i = 0; i < INPUTS; i++) net.w1[i][j] -= rate * x[i] * dh;
      net.b1[j] -= rate * dh;
    }
    trainedSamples++;
  }

  function rank(controls, getLabel) {
    const candidates = [];
    Array.from(controls || []).slice(0, 160).forEach(el => {
      if (!el || el.type === "hidden" || el.disabled) return;
      const value = String(el.value || "").trim();
      if (!value) return;
      const label = getLabel(el) || "";
      const x = features(el, label, value);
      const target = seedLabel(el, label, value);
      if (target >= 0) candidates.push({ el, value, label, x, target });
    });

    // Learn from high-signal labels on the current university page.
    const signature = candidates.map(c => c.target + ":" + c.x.join("")).join("|");
    if (signature && signature !== lastTrainingSignature) {
      for (let epoch = 0; epoch < 60; epoch++) candidates.forEach(c => train(c.x, c.target));
      lastTrainingSignature = signature;
    }

    const best = {};
    candidates.forEach(c => {
      const { p } = forward(c.x);
      const sorted = p.map((score, index) => ({ score, index })).sort((a,b) => b.score-a.score);
      const top = sorted[0], margin = top.score - sorted[1].score;
      if (top.score < 0.48 || margin < 0.07) return;
      const key = CLASSES[top.index];
      if (!best[key] || top.score > best[key].confidence) {
        best[key] = { value: c.value, confidence: top.score, label: c.label };
      }
    });
    return { fields: best, trainedSamples, candidates: candidates.length };
  }

  root.CUFieldNeural = Object.freeze({ rank, version: "0.1.0", classes: CLASSES.slice() });
})(typeof globalThis !== "undefined" ? globalThis : window);
