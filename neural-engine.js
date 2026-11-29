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


  // Academic-document classifier: a tiny offline MLP trained on curated label patterns.
  // It is deliberately used as a high-confidence hint, never as sole proof of a student's data.
  const ACADEMIC_CLASSES = [
    "masterHeader","phdHeader","gpa","registrationDate","semester1","semester2",
    "columnCode","columnSubject","columnHours","columnGrade","courseRow",
    "thesisArabic","thesisEnglish","facultyApproval","universityApproval"
  ];
  const ACADEMIC_PATTERNS = [
    /ماجستير|master|msc/i, /دكتوراه|دكتوراة|phd|doctorate/i,
    /معدل|gpa|grade point|تراكمي/i, /بدايه قيد|تاريخ القيد|تاريخ التسجيل|registration date/i,
    /الترم الاول|الفصل الاول|الفصل الدراسي الاول|semester\s*1|first semester/i,
    /الترم الثاني|الفصل الثاني|الفصل الدراسي الثاني|semester\s*2|second semester/i,
    /كود|code|رمز المقرر/i, /مقرر|المادة|اسم المادة|course|subject/i,
    /ساعات|الساعات المعتمدة|credit hours|hours/i, /تقدير|درجة|grade|mark/i,
    /كود.{0,30}(مقرر|مادة)|course.{0,30}(code|subject)/i,
    /موضوع البحث|موضوع الرساله|عنوان الرساله|thesis.{0,12}title/i,
    /باللغه الانجليزيه|english.{0,12}title/i,
    /موافقه مجلس الكليه|موافقه الكليه|faculty approval/i,
    /موافقه رئيس الجامعه|مجلس الجامعه|university approval/i,
    /باللغه العربيه|arabic.{0,12}title/i,
    /كود المقرر|course code|course id/i,
    /اسم المقرر|اسم الماده|course subject|course title/i,
    /[\\u0600-\\u06FF]{2,}\\s*\\d{3}|[A-Z]{2,}\\s*\\d{3}/i
  ];
  const ACADEMIC_TEMPLATES = [
    ["masterHeader",["ماجستير - هندسة مدنية - كلية الهندسة","Master of Science registration","بيانات قيد الماجستير"]],
    ["phdHeader",["دكتوراه - هندسة كهربائية - كلية الهندسة","PhD registration","بيانات قيد الدكتوراه"]],
    ["gpa",["المعدل التراكمي العام 3.45","المعدل التراكمي 3.20","Cumulative GPA: 3.5"]],
    ["registrationDate",["بداية قيد 2024/10/01","تاريخ التسجيل 2023-09-15","Registration Date 2022/10/01"]],
    ["semester1",["الترم الأول","الفصل الدراسي الأول","First Semester"]],
    ["semester2",["الترم الثاني","الفصل الدراسي الثاني","Second Semester"]],
    ["columnCode",["كود","كود المقرر","Course Code","Course ID","رمز المقرر","رمز المادة"]],
    ["columnSubject",["اسم المقرر","اسم المادة","Course Subject","Course Title","المقرر الدراسي"]],
    ["columnHours",["الساعات المعتمدة","عدد الساعات","Credit Hours"]],
    ["columnGrade",["التقدير","الدرجة","Grade"]],
    ["courseRow",["عام 601 منهجية البحث العلمي 3.0 جيد جدا","MTH 601 Advanced Mathematics 3 A","كود 602 مقرر متقدم 2 ممتاز","ريض 611 تحليل دالي متقدم 3 جيد","CIV 604 Structural Engineering 3 B+","ميك 620 تصميم الماكينات 3 ممتاز"]],
    ["thesisArabic",["موضوع الرسالة باللغة العربية","عنوان البحث","موضوع البحث"]],
    ["thesisEnglish",["Thesis Title in English","موضوع الرساله باللغه الانجليزيه","English Research Title"]],
    ["facultyApproval",["موافقة مجلس الكلية بتاريخ 2024/06/10","Faculty Approval Date","قرار مجلس الكلية"]],
    ["universityApproval",["موافقة رئيس الجامعة بتاريخ 2024/08/01","University Council Approval","مجلس الجامعة"]],
  ];
  const academicNet = (() => {
    const inputCount = ACADEMIC_PATTERNS.length, hiddenCount = 18, outputCount = ACADEMIC_CLASSES.length;
    let seed = 671239;
    const random = () => { seed = seed * 48271 % 2147483647; return (seed / 1073741823.5) - 1; };
    const model = {
      w1: Array.from({length:inputCount},()=>Array.from({length:hiddenCount},()=>random()*0.08)),
      b1: Array(hiddenCount).fill(0),
      w2: Array.from({length:hiddenCount},()=>Array.from({length:outputCount},()=>random()*0.08)),
      b2: Array(outputCount).fill(0)
    };
    const vectorize = text => {
      const s = String(text || "").replace(/[أإآ]/g,"ا").replace(/ة/g,"ه").replace(/ى/g,"ي").toLowerCase();
      return ACADEMIC_PATTERNS.map(re => re.test(s) ? 1 : 0);
    };
    const forwardAcademic = x => {
      const h=model.b1.map((b,j)=>Math.tanh(b+x.reduce((sum,v,i)=>sum+v*model.w1[i][j],0)));
      const z=model.b2.map((b,k)=>b+h.reduce((sum,v,j)=>sum+v*model.w2[j][k],0));
      const mx=Math.max(...z), ex=z.map(v=>Math.exp(v-mx)), total=ex.reduce((a,b)=>a+b,0);
      return {h,p:ex.map(v=>v/total)};
    };
    const examples=[];
    ACADEMIC_TEMPLATES.forEach(([name,phrases])=>phrases.forEach(phrase=>examples.push({x:vectorize(phrase),y:ACADEMIC_CLASSES.indexOf(name)})));
    for(let epoch=0;epoch<260;epoch++){
      examples.forEach(({x,y})=>{
        const {h,p}=forwardAcademic(x), dz=p.map((v,k)=>v-(k===y?1:0)), old=model.w2.map(r=>r.slice()), rate=0.065;
        for(let j=0;j<hiddenCount;j++)for(let k=0;k<outputCount;k++)model.w2[j][k]-=rate*h[j]*dz[k];
        for(let k=0;k<outputCount;k++)model.b2[k]-=rate*dz[k];
        for(let j=0;j<hiddenCount;j++){
          const dh=(1-h[j]*h[j])*dz.reduce((sum,d,k)=>sum+d*old[j][k],0);
          for(let i=0;i<inputCount;i++)model.w1[i][j]-=rate*x[i]*dh;
          model.b1[j]-=rate*dh;
        }
      });
    }
    return text => {
      const x=vectorize(text), {p}=forwardAcademic(x);
      const order=p.map((confidence,index)=>({confidence,index})).sort((a,b)=>b.confidence-a.confidence);
      const top=order[0], margin=top.confidence-order[1].confidence;
      return {type:top.confidence>=0.58 && margin>=0.12 ? ACADEMIC_CLASSES[top.index] : "", confidence:top.confidence, margin};
    };
  })();

  root.CUFieldNeural = Object.freeze({ rank, classifyAcademicText: academicNet, version: "0.2.0", classes: CLASSES.concat(ACADEMIC_CLASSES) });
})(typeof globalThis !== "undefined" ? globalThis : window);
