/**
 * محرك الاستخراج فائق السرعة - كلية الهندسة جامعة القاهرة
 * يستخدم textContent لقراءة النوافذ حتى لو كانت مخفية (visibility: hidden)، ويفحص كافة الأطر دفعة واحدة
 */
(function () {
  "use strict";

  const normalizeDigits = (value) => String(value || "").replace(/[٠-٩۰-۹]/g, d => String("٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹".indexOf(d) % 10));

  const NLP = {
    normalize: function (str) {
      if (!str) return "";
      return String(str)
        .trim()
        .toLowerCase()
        .replace(/[\u064B-\u065F\u0670ـ]/g, "")
        .replace(/[أإآ]/g, "ا")
        .replace(/ة/g, "ه")
        .replace(/ى/g, "ي")
        .replace(/[^\w\s\u0600-\u06FF]/gi, " ")
        .replace(/\s+/g, " ");
    },
    parseDate: function (text) {
      if (!text) return "";
      text = normalizeDigits(text).replace(/[٫٬]/g, ".");
      const m = text.match(/(\d{4}[\-\/\.]\d{1,2}[\-\/\.]\d{1,2})|(\d{1,2}[\-\/\.]\d{1,2}[\-\/\.]\d{4})/);
      return m ? m[0].replace(/[\-\.]/g, "/") : "";
    }
  };

  // قراءة النص بغض النظر عن حالة الإظهار CSS visibility:hidden
  const getText = (el) => (el ? (el.textContent || "").replace(/\s+/g, " ").trim() : "");
  const getRowText = (tr) => Array.from(tr.cells || tr.children || []).map(c => getText(c)).join(" ").trim();

  function getFieldLabelText(el) {
    let labels = [];
    if (el.id) {
      const lbl = el.ownerDocument.querySelector(`label[for="${el.id}"]`);
      if (lbl) labels.push(getText(lbl));
    }
    const formItem = el.closest(".x-form-item");
    if (formItem) {
      const itemLbl = formItem.querySelector(".x-form-item-label, label");
      if (itemLbl) labels.push(getText(itemLbl));
    }
    let td = el.closest("td");
    for (let i = 0; i < 3 && td; i++) {
      if (td.previousElementSibling) {
        const prevTxt = getText(td.previousElementSibling);
        if (prevTxt.length > 1) labels.push(prevTxt);
      }
      td = td.parentElement?.closest("td");
    }
    return labels.join(" ").replace(/\s+/g, " ");
  }

  function extractDocumentData(doc) {
    if (!doc || !doc.body) return null;
    const pageText = (doc.body.textContent || "").replace(/\s+/g, " ");
    if (pageText.length < 15) return null;

    let patch = {};
    let hasNewData = false;

    // 1. البيانات الشخصية
    const allControls = Array.from(doc.querySelectorAll("input, select, textarea"));
    let p = {};

    allControls.forEach(el => {
      if (el.type === "hidden") return;
      const id = (el.id || "").toLowerCase();
      const nameAttr = (el.name || "").toLowerCase();
      const labelTxt = getFieldLabelText(el);
      const val = el.value?.trim() || "";

      if (val && !p.arName) {
        if (id.includes("arname") || nameAttr.includes("arname") ||
            labelTxt.includes("اسم باللغة العربية") || labelTxt.includes("الاسم باللغة العربية") || labelTxt.includes("شهادة الميلاد")) {
          if (/[\u0600-\u06FF]{2,}/.test(val)) p.arName = val;
        }
      }

      if (val && !p.enName) {
        if (id.includes("enname") || nameAttr.includes("enname") ||
            labelTxt.includes("اسم باللغة الانجليزية") || labelTxt.includes("الاسم باللغة الانجليزية") || labelTxt.includes("جواز السفر")) {
          if (/^[A-Za-z\s.\-']{3,}$/.test(val)) p.enName = val;
        }
      }

      if (val && !p.nationalId) {
        if (id.includes("idno") || labelTxt.includes("الرقم القومي") || val.match(/^[23]\d{13}$/)) {
          const nm = val.match(/[23]\d{13}/);
          if (nm) p.nationalId = nm[0];
        }
      }

      if (el.tagName === "SELECT" && el.selectedIndex >= 0 && !p.birthCountry) {
        const selText = getText(el.options[el.selectedIndex]);
        const isCountryField = labelTxt.includes("دولة محافظة الميلاد") || id.includes("ddl_countries") || id.includes("country");
        if (isCountryField && selText && !selText.includes("اختر")) {
          p.birthCountry = selText;
        }
      }
    });

    // Neural semantic reranking: fills only fields that deterministic rules did not find.
    // Low-confidence guesses are ignored; the existing extraction rules remain the fallback.
    if (window.CUFieldNeural && allControls.length) {
      try {
        const neuralResult = window.CUFieldNeural.rank(allControls, getFieldLabelText);
        const fields = neuralResult && neuralResult.fields ? neuralResult.fields : {};
        if (!p.arName && fields.arName && fields.arName.confidence >= 0.50 &&
            /[\u0600-\u06FF]{2,}/.test(fields.arName.value)) {
          p.arName = fields.arName.value;
        }
        if (!p.enName && fields.enName && fields.enName.confidence >= 0.50 &&
            /^[A-Za-z\s.\-']{3,}$/.test(fields.enName.value)) {
          p.enName = fields.enName.value;
        }
        if (!p.nationalId && fields.nationalId && fields.nationalId.confidence >= 0.50) {
          const neuralId = fields.nationalId.value.match(/[23]\d{13}/);
          if (neuralId) p.nationalId = neuralId[0];
        }
        if (!p.birthCountry && fields.birthCountry && fields.birthCountry.confidence >= 0.50 &&
            fields.birthCountry.value.length < 90) {
          p.birthCountry = fields.birthCountry.value;
        }
      } catch (neuralError) {
        // Extraction must continue normally if the optional neural engine fails.
      }
    }

    if (!p.arName) {
      const m = pageText.match(/(?:اسم الطالب|الاسم)\s*[:]\s*([^\r\n\t,–\-]+?)(?=\s*(?:فصل الالتحاق|الجنسية|الرقم|تاريخ|بداية قيد|$))/);
      if (m && !m[1].includes("جامعة") && !m[1].includes("كلية") && m[1].trim().length > 4) {
        p.arName = m[1].trim();
      }
    }
    if (!p.nationalId) {
      const nm = pageText.match(/[23]\d{13}/);
      if (nm) p.nationalId = nm[0];
    }

    // Multi-engine ensemble: keep deterministic extraction primary and record independent evidence.
    if (window.CUEnsembleEngine && window.CUCaptureEngine) {
      try {
        const snapshot = window.CUCaptureEngine.capture(doc);
        const analysis = window.CUEnsembleEngine.analyze(snapshot);
        if (analysis) patch.extractionAudit = {
          sourceUrl: snapshot.url, capturedAt: snapshot.capturedAt, counts: snapshot.counts,
          classifiedRows: analysis.summary.classifiedRows,
          unclassifiedRows: analysis.summary.unclassifiedRows,
          candidateTypes: analysis.summary.candidateTypes
        };
      } catch (engineError) {}
    }

    const dayEl = doc.querySelector('input[id*="BirthDay"], select[id*="BirthDay"]');
    const monthEl = doc.querySelector('select[id*="BirthMonth"], input[id*="BirthMonth"]');
    const yearEl = doc.querySelector('input[id*="BirthYear"], select[id*="BirthYear"]');

    if (dayEl && yearEl && dayEl.value && yearEl.value) {
      const d = dayEl.value.trim();
      const m = monthEl && monthEl.selectedIndex >= 0 ? getText(monthEl.options[monthEl.selectedIndex]) : (monthEl?.value || "1");
      const y = yearEl.value.trim();
      p.dob = `${d} / ${m} / ${y}`;
    }

    if (p.arName || p.enName || p.nationalId || p.birthCountry) {
      patch.personal = p;
      if (p.arName) patch.studentName = p.arName;
      if (p.enName) patch.studentNameEn = p.enName;
      hasNewData = true;
    }

    // 2. استخراج كشف الدرجات مباشرة من الجدول الداخلي باستخدام textContent
    // جمع جداول كشف الدرجات الفعلية فقط، مع استبعاد الجداول الحاوية.
    // تُعكس أولوية ربط الجداول بعلامات «بداية قيد»، بينما يظل ترتيب الصفوف
    // داخل كل جدول كما هو دون عكس المواد نفسها.
    let transcriptTables = Array.from(
      doc.querySelectorAll("#cont_win_3002_divTranscript table, [id*='divTranscript'] table")
    ).filter(t => !t.querySelector("table"));

    if (transcriptTables.length === 0) {
      transcriptTables = Array.from(doc.querySelectorAll("table")).filter(tbl => {
        if (tbl.querySelector("table")) return false;
        const txt = getText(tbl);
        return txt.includes("كود") &&
          (txt.includes("المادة") || txt.includes("مقرر")) &&
          (txt.includes("التقدير") || txt.includes("درجة"));
      });
    }

    if (transcriptTables.length > 0) {
      let curStage = "master";
      let detectedStage = "master";
      let masterCourses = [];
      let phdCourses = [];
      let masterRegDate = "";
      let phdRegDate = "";
      let masterGpa = "-";
      let phdGpa = "-";
      let overallGpa = "-";
      let detectedDept = "";
      let currentSemester = "";

      const normCourseCode = (c) => NLP.normalize(c).replace(/\s+/g, "");
      const failingGrades = new Set(["F", "FA", "W", "I", "UW", "NP", "غ", "راسب"]);

      let colMap = { code: 3, subject: 2, hours: 1, grade: 0 };
      const tableRows = transcriptTables.map(tbl => Array.from(tbl.querySelectorAll("tr")));

      // تحديد آخر «بداية قيد» في ترتيب الشهادة الأصلي أولاً،
      // حتى لا يؤدي عكس جداول الترمين إلى اختيار بداية قيد أقدم أو مختلفة.
      let lastRegistrationTableIndex = -1;
      let lastRegistrationRowIndex = -1;
      for (let tableIndex = 0; tableIndex < tableRows.length; tableIndex++) {
        for (let rowIndex = 0; rowIndex < tableRows[tableIndex].length; rowIndex++) {
          if (NLP.normalize(getRowText(tableRows[tableIndex][rowIndex])).includes("بدايه قيد")) {
            lastRegistrationTableIndex = tableIndex;
            lastRegistrationRowIndex = rowIndex;
          }
        }
      }

      // الاحتفاظ بآخر بداية قيد وما يليها فقط.
      // جدول بداية القيد يظل أولاً، ثم تُعكس جداول الفصول التالية
      // ليظهر الترم الأول قبل الترم الثاني، دون عكس صفوف المواد داخل أي جدول.
      let rows = [];
      if (lastRegistrationTableIndex >= 0) {
        const registrationRows = tableRows[lastRegistrationTableIndex].slice(lastRegistrationRowIndex);
        const semesterRows = tableRows
          .slice(lastRegistrationTableIndex + 1)
          .reverse()
          .flat();
        rows = registrationRows.concat(semesterRows);
      } else {
        rows = tableRows.flat();
      }

      // جلب المواد صفاً بصف واحدة تلو الأخرى مع حفظ رقم الصف الفعلي rowIndex
      for (let i = 0; i < rows.length; i++) {
        const r = rows[i];
        const textRow = getRowText(r);
        const normRow = NLP.normalize(textRow);
        const academicHint = window.CUFieldNeural?.classifyAcademicText(textRow) || { type: "", confidence: 0 };

        // اسم الطالب إن وجد في الهيدر
        if (textRow.includes("اسم الطالب:") && !p.arName) {
          const nm = textRow.match(/اسم الطالب\s*:\s*([^\n\r]+)/);
          if (nm) {
            patch.studentName = nm[1].trim();
            patch.personal = patch.personal || {};
            patch.personal.arName = patch.studentName;
          }
        }

        // المعدل التراكمي العام أو الفصلي
        if (textRow.includes("المعدل التراكمى العام")) {
          const gm = normalizeDigits(textRow).match(/([\d.]+)/);
          if (gm) overallGpa = gm[1];
        } else if (textRow.includes("المعدل التراكمى") || (academicHint.type === "gpa" && /[0-9٠-٩]/.test(textRow))) {
          const gm = normalizeDigits(textRow).match(/([\d.]+)/);
          if (gm && gm[1] !== "0" && gm[1] !== "0.0") {
            if (curStage === "master") masterGpa = gm[1];
            else phdGpa = gm[1];
          }
        }

        // عناوين المراحل والفصول
        const isHeaderRow = r.querySelector("td[colspan]") || normRow.includes("بداية قيد") || academicHint.type === "masterHeader" || academicHint.type === "phdHeader";
        if (academicHint.type === "semester1") currentSemester = "first";
        if (academicHint.type === "semester2") currentSemester = "second";
        if (academicHint.type === "registrationDate") {
          const registrationDate = NLP.parseDate(textRow);
          if (registrationDate && curStage === "master" && !masterRegDate) masterRegDate = registrationDate;
          if (registrationDate && curStage === "phd") phdRegDate = registrationDate;
        }
        if (isHeaderRow && (normRow.includes("ماجستير") || normRow.includes("دكتوراه") || normRow.includes("تجزئة") || academicHint.type === "masterHeader" || academicHint.type === "phdHeader")) {
          if (normRow.includes("دكتوراه") || academicHint.type === "phdHeader") {
            curStage = "phd";
            detectedStage = "phd";
          } else if (normRow.includes("ماجستير") || academicHint.type === "masterHeader") {
            curStage = "master";
            detectedStage = "master";
          } else if (normRow.includes("تجزئة")) {
            curStage = "phd";
            detectedStage = "phd";
          }

          const bDate = textRow.match(/\(([^)]+)\)/);
          const parsedD = NLP.parseDate(bDate ? bDate[1] : (academicHint.type === "registrationDate" ? textRow : ""));
          if (parsedD) {
            if (curStage === "master" && !masterRegDate) masterRegDate = parsedD;
            if (curStage === "phd") phdRegDate = parsedD;
          }

          const deptMatch = textRow.match(/(?:ماجستير|دكتوراه|تجزئة دكتوراه)\s*[-–]\s*([^-–]+)\s*[-–]/);
          if (deptMatch && !detectedDept) {
            detectedDept = deptMatch[1].trim();
          }
          continue;
        }

        // رؤوس الأعمدة
        if (textRow.includes("كود") && (textRow.includes("مقرر") || textRow.includes("المادة"))) {
          const ths = Array.from(r.querySelectorAll("td, th")).map(c => NLP.normalize(getText(c)));
          ths.forEach((colTitle, idx) => {
            const columnHint = window.CUFieldNeural?.classifyAcademicText(getText(r.querySelectorAll("td, th")[idx]))?.type || "";
            if (colTitle.includes("كود") || columnHint === "columnCode") colMap.code = idx;
            else if (colTitle.includes("مقرر") || colTitle.includes("ماده") || columnHint === "columnSubject") colMap.subject = idx;
            else if (colTitle.includes("ساع") || columnHint === "columnHours") colMap.hours = idx;
            else if (colTitle.includes("تقدير") || colTitle.includes("درج") || columnHint === "columnGrade") colMap.grade = idx;
          });
          continue;
        }

        // صفوف المواد
        const cells = r.querySelectorAll("td");
        if (cells.length >= 4) {
          let code = getText(cells[colMap.code]);
          let subject = getText(cells[colMap.subject]);
          let hours = getText(cells[colMap.hours]) || "3.0";
          let grade = getText(cells[colMap.grade]);

          // If the neural classifier recognizes a course row, recover shifted columns conservatively.
          if (academicHint.type === "courseRow" && (!code || !subject || !grade)) {
            const values = Array.from(cells).map(cell => getText(cell));
            const codeValue = values.find(value => /[\u0600-\u06FF]{2,}\s*\d{3}|[A-Z]{2,}\s*\d{3}/i.test(value));
            const gradeValue = values.find(value => /^(A\+?|A-|B\+?|B-|C\+?|C-|D\+?|D-|F|ممتاز|جيد جدا|جيد|مقبول|راسب|غ)$/i.test(value.trim()));
            const hoursValue = values.find(value => /^\d{1,2}(?:\.\d{1,2})?$/.test(value.trim()) && Number(value) > 0 && Number(value) <= 60);
            if (!code && codeValue) code = codeValue;
            if (!grade && gradeValue) grade = gradeValue;
            if (hoursValue && (!hours || hours === "3.0")) hours = hoursValue;
            if (!subject) {
              subject = values.find(value => value.length > 4 && value !== code && value !== grade &&
                value !== hours && !/[\u0600-\u06FF]{2,}\s*\d{3}|[A-Z]{2,}\s*\d{3}/i.test(value)) || "";
            }
          }

          if (code && subject && !code.includes("كود") && hours !== "0.0" && hours !== "0" && grade !== "" && !grade.includes("معفى") && !grade.includes("UNKNOWN")) {
            // رقم تسلسلي موحد يحافظ على ترتيب الصفوف حتى عند تعدد الجداول.
            const rowIndex = i;
            const courseObj = { code, subject, hours, grade, rowIndex, ...(currentSemester ? { semester: currentSemester } : {}) };
            const targetArr = curStage === "master" ? masterCourses : phdCourses;
            const nCode = normCourseCode(code);
            // Preserve every source occurrence, including repeated attempts and same-code rows.
            targetArr.push(courseObj);
          }
        }
      }

      masterCourses.sort((a, b) => a.rowIndex - b.rowIndex);
      phdCourses.sort((a, b) => a.rowIndex - b.rowIndex);

      if (overallGpa !== "-") {
        if (detectedStage === "phd") phdGpa = overallGpa;
        else masterGpa = overallGpa;
      }

      patch.hasTranscript = true;
      patch.masterCourses = masterCourses;
      patch.phdCourses = phdCourses;
      if (masterCourses.length > 0) {
        patch.masterGpa = masterGpa;
        if (masterRegDate) patch.masterRegDate = masterRegDate;
      }
      if (phdCourses.length > 0) {
        patch.phdGpa = phdGpa;
        if (phdRegDate) patch.phdRegDate = phdRegDate;
      }
      if (masterCourses.length > 0 || phdCourses.length > 0) {
        hasNewData = true;
      }

      if (detectedDept) patch.department = detectedDept;
      patch.detectedLatestStage = detectedStage;
    }

    // 3. استخراج موضوع البحث
    let arThesis = "", enThesis = "", facDate = "", univDate = "";
    allControls.forEach(el => {
      const id = (el.id || "").toLowerCase();
      const val = (el.value !== undefined ? el.value : getText(el)).trim();
      if (!val || val.length < 10 || val.length > 600) return;
      const rowTxt = getFieldLabelText(el);
      const thesisHint = window.CUFieldNeural?.classifyAcademicText(rowTxt + " " + id)?.type || "";

      if ((id.includes("en") && (id.includes("title") || id.includes("thesis") || id.includes("subject"))) ||
          rowTxt.includes("باللغة الإنجليزية") || rowTxt.includes("باللغة الانجليزية") || rowTxt.includes("English") || thesisHint === "thesisEnglish") {
        if (/^[A-Za-z0-9\s\-_,:;.'"()\/&]+$/.test(val) && val.split(/\s+/).length >= 3 && !enThesis) {
          enThesis = val.replace(/^["“«]+|["”»]+$/g, "").replace(/\s+/g, " ").trim();
        }
      }

      if ((id.includes("ar") && (id.includes("title") || id.includes("thesis") || id.includes("subject"))) ||
          rowTxt.includes("موضوع البحث") || rowTxt.includes("موضوع الرسالة") || rowTxt.includes("عنوان الرسالة") || thesisHint === "thesisArabic") {
        if (/[\u0600-\u06FF]{5,}/.test(val) && !val.includes("موضوع البحث") && !val.includes("لجنة الحكم") && !arThesis) {
          arThesis = val.replace(/^["“«]+|["”»]+$/g, "").replace(/\s+/g, " ").trim();
        }
      }
    });

    const rawText = (doc.body.innerText || doc.body.textContent || "");
    if (!arThesis) {
      const arBlock = rawText.match(/(?:موضوع البحث|موضوع الرسالة|عنوان الرسالة)(?:\s*باللغة العربية)?\s*[:\-]*([\s\S]{10,500}?)(?=(?:موضوع البحث باللغة|عنوان البحث باللغة|Thesis Title|أعضاء لجنة|تشكيل لجنة|لجنة الحكم|المشرفون|تاريخ|موافقة|$))/i);
      if (arBlock && arBlock[1]) {
        let candidate = arBlock[1].replace(/["“”«»]/g, "").replace(/\s+/g, " ").trim();
        candidate = candidate.replace(/[A-Za-z\s]{15,}.*$/, "").trim();
        if (candidate.length >= 10 && /[\u0600-\u06FF]/.test(candidate)) arThesis = candidate;
      }
    }

    if (!enThesis) {
      const enBlock = rawText.match(/(?:موضوع البحث باللغة الإنجليزية|موضوع الرسالة باللغة الإنجليزية|عنوان البحث باللغة الإنجليزية|Thesis Title|Research Title)(?:\s*in English)?\s*[:\-]*\s*["“«]?([A-Za-z0-9\s\-_,:;.'()\/&\n\r]{10,500}?)["”»]?(?=(?:\n\s*[\u0600-\u06FF]|أعضاء لجنة|تشكيل لجنة|لجنة الحكم|المشرفون|تاريخ|موافقة|Committee|$))/i);
      if (enBlock && enBlock[1]) {
        enThesis = enBlock[1].replace(/["“”«»]/g, "").replace(/\s+/g, " ").trim();
      }
    }

    const facMatch = rawText.match(/موافقة مجلس الكلية[^\d]*(\d{4}[\-\/\.]\d{1,2}[\-\/\.]\d{1,2}|\d{1,2}[\-\/\.]\d{1,2}[\-\/\.]\d{4})/);
    if (facMatch) facDate = NLP.parseDate(facMatch[0]);

    const univMatch = rawText.match(/(?:موافقة رئيس الجامعة|مجلس الجامعة)[^\d]*(\d{4}[\-\/\.]\d{1,2}[\-\/\.]\d{1,2}|\d{1,2}[\-\/\.]\d{1,2}[\-\/\.]\d{4})/);
    if (univMatch) univDate = NLP.parseDate(univMatch[0]);

    // Neural fallback for differently worded approval lines and Arabic-Indic dates.
    if (!facDate || !univDate) {
      rawText.split(/[\r\n]+/).forEach(line => {
        const hint = window.CUFieldNeural?.classifyAcademicText(line);
        const parsed = NLP.parseDate(line);
        if (!parsed || !hint) return;
        if (!facDate && hint.type === "facultyApproval") facDate = parsed;
        if (!univDate && hint.type === "universityApproval") univDate = parsed;
      });
    }

    if (arThesis || enThesis || facDate || univDate) {
      patch.thesis = {};
      if (arThesis) patch.thesis.arThesis = arThesis;
      if (enThesis) patch.thesis.enThesis = enThesis;
      if (facDate) patch.thesis.facultyApprovalDate = facDate;
      if (univDate) patch.thesis.universityApprovalDate = univDate;
      hasNewData = true;
    }

    return hasNewData ? patch : null;
  }

  function executeFastExtraction() {
    let patches = [];
    let snapshots = [];
    const collect = doc => {
      if (window.CUCaptureEngine) {
        try { const raw = window.CUCaptureEngine.capture(doc); if (raw) snapshots.push(raw); } catch (e) {}
      }
      const patch = extractDocumentData(doc);
      if (patch) patches.push(patch);
    };
    collect(document);

    if (window === window.top) {
      Array.from(document.querySelectorAll("iframe")).forEach(frame => {
        try {
          const frameDoc = frame.contentDocument || frame.contentWindow?.document;
          if (frameDoc) collect(frameDoc);
        } catch (e) { /* Cross-origin frames run their own content script. */ }
      });
    }
    if (patches.length === 0 && snapshots.length === 0) return;

    chrome.storage.local.get(["cuStudentRecord", "cuExtractionEvidence"], res => {
      let existing = res.cuStudentRecord || {};
      patches.forEach(patch => {
        const sameNid = patch.personal?.nationalId && existing.personal?.nationalId &&
          patch.personal.nationalId === existing.personal.nationalId;
        const differentNid = patch.personal?.nationalId && existing.personal?.nationalId && !sameNid;
        const newName = NLP.normalize(patch.studentName).replace(/\s+/g, "");
        const oldName = NLP.normalize(existing.studentName).replace(/\s+/g, "");
        const differentName = !sameNid && newName && oldName && newName !== oldName;
        if (differentNid || differentName) existing = {};
        if (window.CUReconcileEngine) {
          existing = window.CUReconcileEngine.mergeRecord(existing, patch);
        } else {
          Object.keys(patch).forEach(key => {
            if (["personal","thesis","extractionAudit","_ensembleCandidates","masterCourses","phdCourses"].includes(key)) return;
            if (patch[key] != null && patch[key] !== "" && patch[key] !== "-") existing[key] = patch[key];
          });
          for (const group of ["personal","thesis"]) if (patch[group]) {
            existing[group] = existing[group] || {};
            Object.entries(patch[group]).forEach(([key,value]) => { if (value != null && value !== "") existing[group][key] = value; });
          }
          if (patch.masterCourses?.length) existing.masterCourses = [...(existing.masterCourses||[]), ...patch.masterCourses];
          if (patch.phdCourses?.length) existing.phdCourses = [...(existing.phdCourses||[]), ...patch.phdCourses];
        }
      });

      // Keep the latest full raw snapshot for each source URL, outside the printable record.
      const evidence = res.cuExtractionEvidence || { schema: "cu.evidence-ledger.v1", sources: {} };
      evidence.sources = evidence.sources || {};
      snapshots.forEach(snapshot => {
        const key = snapshot.url || ("document-" + Object.keys(evidence.sources).length);
        evidence.sources[key] = snapshot;
      });
      evidence.updatedAt = new Date().toISOString();
      chrome.storage.local.set({ cuStudentRecord: existing, cuExtractionEvidence: evidence });
    });
  }

  let debounceTimer = null;
  function scheduleExtraction() {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(executeFastExtraction, window === window.top ? 150 : 220);
  }

  chrome.runtime.onMessage?.addListener((request, sender, sendResponse) => {
    if (request.action === "reScanPage") {
      executeFastExtraction();
      sendResponse({ status: "success" });
    }
  });

  if (window === window.top) {
    executeFastExtraction();
  } else {
    setTimeout(executeFastExtraction, 60);
  }
  const obs = new MutationObserver(scheduleExtraction);
  obs.observe(document.body, { childList: true, subtree: true });
})();