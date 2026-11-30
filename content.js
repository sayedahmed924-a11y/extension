/* Copyright (c) 2026 Zaghloul Sayed Zaghloul Sayed. All rights reserved.
 * Proprietary software. No copying, modification, redistribution, or
 * commercial use without prior written permission. See LICENSE.
 */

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

  // Deterministic rules always get first chance. AI engines are consulted only
  // when the core rules cannot identify the text (fallback completion).
  const classifyAcademic = (text, context) => {
    const s = NLP.normalize(text);
    const rules = [
      ["phdHeader", /دكتوراه|تجزئة دكتوراه|doctor of philosophy|\bphd\b/],
      ["masterHeader", /ماجستير|درجة الماجستير|master of science|\bmsc\b/],
      ["registrationDate", /بدايه قيد|تاريخ القيد|تاريخ التسجيل|registration date/],
      ["gpa", /المعدل التراكمي|المعدل التراكمى|المعدل التراكمى|\bgpa\b/],
      ["columnCode", /كود المقرر|كود الماده|رمز المقرر|\bcourse code\b/],
      ["columnSubject", /اسم المقرر|اسم الماده|المقرر الدراسي|\bcourse (title|subject)\b/],
      ["columnHours", /الساعات المعتمده|عدد الساعات|\bcredit hours\b/],
      ["columnGrade", /التقدير|الدرجه|\bgrade\b|\bmark\b/],
      ["semester1", /الترم الاول|الفصل الدراسي الاول|الفصل الاول|first semester/],
      ["semester2", /الترم الثاني|الفصل الدراسي الثاني|الفصل الثاني|second semester/]
    ];
    for (const [type, pattern] of rules) {
      if (pattern.test(s)) return { type, confidence: 1, source: "core-rules" };
    }
    // AI fallback order: ensemble/semantic first, then local neural classifier.
    try {
      const smart = window.CUIntelligentFieldEngine?.classify(text, context);
      if (smart?.type && smart.confidence >= 0.55) return { ...smart, source: "ai-fallback" };
    } catch (_) {}
    try {
      const ensemble = window.CUEnsembleEngine?.classify(text, context);
      if (ensemble?.type && ensemble.confidence >= 0.60) return { ...ensemble, source: "ai-fallback" };
    } catch (_) {}
    try {
      const neural = window.CUFieldNeural?.classifyAcademicText(text);
      if (neural?.type && neural.confidence >= 0.65) return { ...neural, source: "ai-fallback" };
    } catch (_) {}
    return { type: "", confidence: 0 };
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
    const relevantTextNodes = Array.from(doc.querySelectorAll("label,td,th,p,span,div"))
      .filter(el => {
        const t = el.childElementCount ? "" : getText(el);
        return t && /اسم الطالب|الاسم باللغة|اسم باللغة|الرقم القومي|دولة محافظة الميلاد|موضوع البحث|موضوع الرسالة|عنوان الرسالة|thesis title|research title|موافقة مجلس الكلية|موافقة رئيس الجامعة|مجلس الجامعة|بداية قيد/i.test(t);
      }).map(getText).filter(Boolean);
    const pageText = relevantTextNodes.join(" ").replace(/\s+/g, " ");
    if (pageText.length < 15) return null;

    let patch = {};
    let hasNewData = false;

    // 1. البيانات الشخصية
    const allControls = Array.from(doc.querySelectorAll("input, select, textarea")).filter(el => {
      const idName = ((el.id || "") + " " + (el.name || "")).toLowerCase();
      const label = getFieldLabelText(el);
      return /arname|enname|idno|country|birth(day|month|year)|thesis|title|subject/.test(idName) ||
        /اسم الطالب|الاسم باللغة|اسم باللغة|الرقم القومي|دولة محافظة الميلاد|موضوع البحث|موضوع الرسالة|عنوان الرسالة|باللغة الإنجليزية|باللغة الانجليزية/.test(label);
    });
    let p = {};

    allControls.forEach(el => {
      if (el.type === "hidden") return;
      const id = (el.id || "").toLowerCase();
      const nameAttr = (el.name || "").toLowerCase();
      const labelTxt = getFieldLabelText(el);
      const val = el.value?.trim() || "";

      if (val && !p.arName) {
        if (id.includes("arname") || nameAttr.includes("arname") ||
            labelTxt.includes("اسم الطالب") || labelTxt.includes("اسم باللغة العربية") || labelTxt.includes("الاسم باللغة العربية") || labelTxt.includes("شهادة الميلاد")) {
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

    // Fallback completion: use AI only for fields that deterministic extraction left empty.
    if (window.CUFieldNeural && allControls.length) {
      try {
        const result = window.CUFieldNeural.rank(allControls, getFieldLabelText);
        const fields = result?.fields || {};
        if (!p.arName && fields.arName?.confidence >= 0.65 && /[\\u0600-\\u06FF]{2,}/.test(fields.arName.value || "")) p.arName = fields.arName.value;
        if (!p.enName && fields.enName?.confidence >= 0.65 && /^[A-Za-z\\s.\\-']{3,}$/.test(fields.enName.value || "")) p.enName = fields.enName.value;
        if (!p.nationalId && fields.nationalId?.confidence >= 0.70) {
          const match = normalizeDigits(fields.nationalId.value).match(/[23]\\d{13}/);
          if (match) p.nationalId = match[0];
        }
        if (!p.birthCountry && fields.birthCountry?.confidence >= 0.70 && fields.birthCountry.value?.length <= 90) p.birthCountry = fields.birthCountry.value;
      } catch (_) { /* optional fallback must never interrupt core extraction */ }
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

    // No page-wide snapshots or generic evidence are created.\n\n    const dayEl = doc.querySelector('input[id*="BirthDay"], select[id*="BirthDay"]');
    const monthEl = doc.querySelector('select[id*="BirthMonth"], input[id*="BirthMonth"]');
    const yearEl = doc.querySelector('input[id*="BirthYear"], select[id*="BirthYear"]');

    if (dayEl && yearEl && dayEl.value && yearEl.value) {
      const d = dayEl.value.trim();
      const m = monthEl && monthEl.selectedIndex >= 0 ? getText(monthEl.options[monthEl.selectedIndex]) : (monthEl?.value || "1");
      const y = yearEl.value.trim();
      p.dob = `${d} / ${m} / ${y}`;
    }

    if (p.arName || p.enName || p.nationalId || p.birthCountry || p.dob) {
      patch.personal = p;
      if (p.arName) patch.studentName = p.arName;
      if (p.enName) patch.studentNameEn = p.enName;
      hasNewData = true;
    }

    // 2. استخراج كشف الدرجات مباشرة من الجدول الداخلي باستخدام textContent
    // جمع جداول كشف الدرجات الفعلية فقط، مع استبعاد الجداول الحاوية.
    // تُعكس أولوية ربط الجداول بعلامات «بداية قيد»، بينما يظل ترتيب الصفوف
    // داخل كل جدول كما هو دون عكس المواد نفسها.
    const allTables = Array.from(doc.querySelectorAll("table"));
    const isCourseTable = (tbl, tableRows) => {
      if (tbl.querySelector("table")) return false;
      const txt = getText(tbl);
      const hasCode = /كود|رمز|code/i.test(txt);
      const hasSubject = /ماده|مادة|مقرر|course|subject/i.test(txt);
      const hasGrade = /تقدير|درجه|درجة|grade|mark/i.test(txt);
      if (hasCode && hasSubject && hasGrade) return true;
      return (tableRows || []).some(row => classifyAcademic(getRowText(row)).type === "courseRow");
    };
    const semesterPlan = window.CUSemesterSequenceEngine?.buildPlan(allTables, {
      getRows: table => Array.from(table.querySelectorAll("tr")).filter(row => row.closest("table") === table),
      getRowText,
      normalize: NLP.normalize,
      parseDate: NLP.parseDate,
      isCourseTable
    });
    let transcriptTables = semesterPlan
      ? semesterPlan.courseTables
      : allTables.filter(tbl => isCourseTable(tbl, Array.from(tbl.querySelectorAll("tr")).filter(row => row.closest("table") === tbl)));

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
      const rows = semesterPlan && semesterPlan.rows.length
        ? semesterPlan.rows
        : transcriptTables.flatMap(tbl => Array.from(tbl.querySelectorAll("tr")).map(row => ({ row, semester: "", role: "course" })));

      // جلب المواد صفاً بصف واحدة تلو الأخرى مع حفظ رقم الصف الفعلي rowIndex
      for (let i = 0; i < rows.length; i++) {
        const rowEntry = rows[i];
        const r = rowEntry.row;
        if (rowEntry.stage === "master" || rowEntry.stage === "phd") curStage = rowEntry.stage;
        if (rowEntry.semester) currentSemester = rowEntry.semester;
        const textRow = getRowText(r);
        const normRow = NLP.normalize(textRow);
        const academicHint = classifyAcademic(textRow);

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
        // Registration-anchored table order is authoritative when both semester tables are found.
        if (!(semesterPlan && semesterPlan.verified)) {
          if (academicHint.type === "semester1") currentSemester = "first";
          if (academicHint.type === "semester2") currentSemester = "second";
        }
        if (academicHint.type === "registrationDate" || /بداية\s*قيد|تاريخ\s*القيد|تاريخ\s*التسجيل|registration\s*date/i.test(textRow)) {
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
        if ((textRow.includes("كود") && (textRow.includes("مقرر") || textRow.includes("المادة"))) || Array.from(r.querySelectorAll("td, th")).some(cell => ["columnCode","columnSubject","columnHours","columnGrade"].includes(classifyAcademic(getText(cell), { tag: "th" }).type))) {
          const headerCells = Array.from(r.querySelectorAll("td, th"));
          // AI table mapping fills only columns the deterministic header parser did not identify.
          try {
            const suggested = window.CUTableIntelligence?.mapHeaders(headerCells, classifyAcademic);
            if (suggested) for (const key of ["code", "subject", "hours", "grade"]) {
              if (!Number.isInteger(colMap[key]) && Number.isInteger(suggested[key])) colMap[key] = suggested[key];
            }
          } catch (_) { /* keep deterministic column mapping */ }
          const ths = headerCells.map(c => NLP.normalize(getText(c)));
          ths.forEach((colTitle, idx) => {
            const columnHint = classifyAcademic(getText(headerCells[idx]), { tag: "th" }).type;
            if (colTitle.includes("كود") || columnHint === "columnCode") colMap.code = idx;
            else if (colTitle.includes("مقرر") || colTitle.includes("ماده") || columnHint === "columnSubject") colMap.subject = idx;
            else if (colTitle.includes("ساع") || columnHint === "columnHours") colMap.hours = idx;
            else if (colTitle.includes("تقدير") || colTitle.includes("درج") || columnHint === "columnGrade") colMap.grade = idx;
          });
          continue;
        }

        // صفوف المواد
        const cells = r.querySelectorAll("td");
        if (cells.length >= 3) {
          let code = getText(cells[colMap.code]);
          let subject = getText(cells[colMap.subject]);
          let hours = getText(cells[colMap.hours]) || "3.0";
          let grade = getText(cells[colMap.grade]);

          // Deterministic fallback for shifted course columns; no AI classifier required.
          if (!code || !subject || !grade) {
            const values = Array.from(cells).map(cell => getText(cell));
            const codeValue = values.find(value => /[\\u0600-\\u06FF]{2,}\s*\\d{3}|[A-Z]{2,}\s*\\d{3}/i.test(value));
            const gradeValue = values.find(value => /^(A\\+?|A-|B\\+?|B-|C\\+?|C-|D\\+?|D-|F|ممتاز|جيد جدا|جيد|مقبول|راسب|غ)$/i.test(value.trim()));
            const hoursValue = values.find(value => /^\\d{1,2}(?:\\.\\d{1,2})?$/.test(value.trim()) && Number(value) > 0 && Number(value) <= 60);
            if (!code && codeValue) code = codeValue;
            if (!grade && gradeValue) grade = gradeValue;
            if (hoursValue && (!hours || hours === "3.0")) hours = hoursValue;
            if (!subject) subject = values.find(value => value.length > 4 && value !== code && value !== grade &&
              value !== hours && !/[\\u0600-\\u06FF]{2,}\s*\\d{3}|[A-Z]{2,}\s*\\d{3}/i.test(value)) || "";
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
      const thesisHint = classifyAcademic(rowTxt + " " + id).type;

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

    const rawText = relevantTextNodes.join("\n");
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

    // AI fallback may complete approval dates only when deterministic parsing found none.
    if (!facDate || !univDate) {
      try {
        rawText.split(/[\\r\\n]+/).forEach(line => {
          const hint = classifyAcademic(line);
          const parsed = NLP.parseDate(line);
          if (!parsed) return;
          if (!facDate && hint.type === "facultyApproval") facDate = parsed;
          if (!univDate && hint.type === "universityApproval") univDate = parsed;
        });
      } catch (_) { /* continue with the fields already extracted */ }
    }

    if (arThesis || enThesis || facDate || univDate) {
      patch.thesis = {};
      if (arThesis) patch.thesis.arThesis = arThesis;
      if (enThesis) patch.thesis.enThesis = enThesis;
      if (facDate) patch.thesis.facultyApprovalDate = facDate;
      if (univDate) patch.thesis.universityApprovalDate = univDate;
      hasNewData = true;
    }

    // Validation is advisory-only. Keep every value accepted by core or fallback;
    // malformed suggestions are not promoted, and no existing value is deleted.
    return hasNewData && Object.keys(patch).length ? patch : null;
  }

  function executeFastExtraction() {
    const patches = [];
    const collect = doc => {
      const patch = extractDocumentData(doc);
      if (patch) patches.push(patch);
    };
    collect(document);
    if (window === window.top) {
      Array.from(document.querySelectorAll("iframe")).forEach(frame => {
        try {
          const frameDoc = frame.contentDocument || frame.contentWindow?.document;
          if (frameDoc) collect(frameDoc);
        } catch (e) { /* Cross-origin frames run their own permitted content script. */ }
      });
    }
    if (!patches.length) return;
    chrome.runtime.sendMessage({ action: "CU_COMMIT_EXTRACTION", patches }, () => {
      if (chrome.runtime.lastError) return;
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