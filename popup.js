document.addEventListener("DOMContentLoaded", () => {
  // عناصر الواجهة
  const badgeStatus = document.getElementById("badgeStatus");
  const reasoningItems = document.getElementById("reasoningItems");
  const honorsBadge = document.getElementById("honorsBadge");
  const avatarBox = document.getElementById("avatarBox");
  const photoInput = document.getElementById("photoInput");

  const dispName = document.getElementById("dispName");
  const dispNid = document.getElementById("dispNid");
  const dispGov = document.getElementById("dispGov");
  const dispDept = document.getElementById("dispDept");
  const dispSubDept = document.getElementById("dispSubDept");
  const dispThesis = document.getElementById("dispThesis");
  const dispGpa = document.getElementById("dispGpa");
  const gpaAuditChip = document.getElementById("gpaAuditChip");
  const dispRegDate = document.getElementById("dispRegDate");
  const coursesTableBody = document.getElementById("coursesTableBody");
  const countMaster = document.getElementById("countMaster");
  const countPhD = document.getElementById("countPhD");

  const btnTabMaster = document.getElementById("btnTabMaster");
  const btnTabPhD = document.getElementById("btnTabPhD");

  const selBylaw = document.getElementById("selBylaw");
  const inputSearchCourse = document.getElementById("inputSearchCourse");
  const dlCourses = document.getElementById("dlCourses");
  const selGrade = document.getElementById("selGrade");
  const btnAddCourse = document.getElementById("btnAddCourse");

  const btnLangAr = document.getElementById("btnLangAr");
  const btnLangEn = document.getElementById("btnLangEn");
  const badgeLangCert = document.getElementById("badgeLangCert");
  const badgeLangTrans = document.getElementById("badgeLangTrans");
  const badgeLangFull = document.getElementById("badgeLangFull");

  const btnReSync = document.getElementById("btnReSync");
  const btnClear = document.getElementById("btnClear");

  const btnPrintCert = document.getElementById("btnPrintCert");
  const btnPrintTranscript = document.getElementById("btnPrintTranscript");
  const btnPrintFull = document.getElementById("btnPrintFull");

  let activeStage = "master";
  let printLanguage = "ar";
  let bylawsDB = {};
  let stageInitialized = false;

  btnLangAr.addEventListener("click", () => setPrintLanguage("ar"));
  btnLangEn.addEventListener("click", () => setPrintLanguage("en"));

  function setPrintLanguage(lang) {
    printLanguage = lang;
    if (lang === "ar") {
      btnLangAr.classList.add("active");
      btnLangEn.classList.remove("active");
      badgeLangCert.textContent = "عربي";
      badgeLangTrans.textContent = "عربي";
      badgeLangFull.textContent = "عربي";
    } else {
      btnLangEn.classList.add("active");
      btnLangAr.classList.remove("active");
      badgeLangCert.textContent = "English";
      badgeLangTrans.textContent = "English";
      badgeLangFull.textContent = "English";
    }
  }

  // =========================================================================
  // المحرك الدلالي وفك شفرة الرقم القومي ومحل/دولة الميلاد
  // =========================================================================
  const LogicEngine = {
    toTitleCase: function (str) {
      if (!str) return "";
      return str.toLowerCase().split(/\s+/).map(word => {
        if (!word) return "";
        return word.charAt(0).toUpperCase() + word.slice(1);
      }).join(' ');
    },

    countriesMap: {
      "المملكة العربية السعودية": "Saudi Arabia",
      "السعودية": "Saudi Arabia",
      "الكويت": "Kuwait",
      "الامارات": "United Arab Emirates",
      "الإمارات": "United Arab Emirates",
      "قطر": "Qatar",
      "البحرين": "Bahrain",
      "عمان": "Oman",
      "سلطنة عمان": "Oman",
      "الاردن": "Jordan",
      "الأردن": "Jordan",
      "العراق": "Iraq",
      "سوريا": "Syria",
      "لبنان": "Lebanon",
      "فلسطين": "Palestine",
      "اليمن": "Yemen",
      "ليبيا": "Libya",
      "السودان": "Sudan",
      "الجزائر": "Algeria",
      "تونس": "Tunisia",
      "المغرب": "Morocco",
      "الولايات المتحدة": "USA",
      "انجلترا": "UK",
      "بريطانيا": "UK",
      "كندا": "Canada",
      "المانيا": "Germany",
      "ألمانيا": "Germany",
      "فرنسا": "France",
      "ايطاليا": "Italy",
      "إيطاليا": "Italy",
      "اسبانيا": "Spain",
      "أسبانيا": "Spain"
    },

    governoratesDB: {
      "01": { ar: "القاهرة", en: "Cairo" },
      "02": { ar: "الإسكندرية", en: "Alexandria" },
      "03": { ar: "بورسعيد", en: "Port Said" },
      "04": { ar: "السويس", en: "Suez" },
      "11": { ar: "دمياط", en: "Damietta" },
      "12": { ar: "الدقهلية", en: "Dakahlia" },
      "13": { ar: "الشرقية", en: "Sharkia" },
      "14": { ar: "القليوبية", en: "Qalyubia" },
      "15": { ar: "كفر الشيخ", en: "Kafr El Sheikh" },
      "16": { ar: "الغربية", en: "Gharbia" },
      "17": { ar: "المنوفية", en: "Monufia" },
      "18": { ar: "البحيرة", en: "Beheira" },
      "19": { ar: "الإسماعيلية", en: "Ismailia" },
      "21": { ar: "الجيزة", en: "Giza" },
      "22": { ar: "بني سويف", en: "Beni Suef" },
      "23": { ar: "الفيوم", en: "Fayoum" },
      "24": { ar: "المنيا", en: "Minya" },
      "25": { ar: "أسيوط", en: "Assiut" },
      "26": { ar: "سوهاج", en: "Sohag" },
      "27": { ar: "قنا", en: "Qena" },
      "28": { ar: "أسوان", en: "Aswan" },
      "29": { ar: "الأقصر", en: "Luxor" },
      "31": { ar: "البحر الأحمر", en: "Red Sea" },
      "32": { ar: "الوادي الجديد", en: "New Valley" },
      "33": { ar: "مطروح", en: "Matrouh" },
      "34": { ar: "شمال سيناء", en: "North Sinai" },
      "35": { ar: "جنوب سيناء", en: "South Sinai" },
      "88": { ar: "المملكة العربية السعودية", en: "Saudi Arabia" }
    },

    arabicToEnglishNamesDict: {
      "محمد": "Mohamed", "احمد": "Ahmed", "أحمد": "Ahmed", "محمود": "Mahmoud", "مصطفى": "Mostafa", "مصطفي": "Mostafa",
      "طه": "Taha", "علي": "Ali", "على": "Ali", "حسن": "Hassan", "حسين": "Hussein", "ابراهيم": "Ibrahim", "إبراهيم": "Ibrahim",
      "هاجر": "Hajar", "ايمن": "Ayman", "أيمن": "Ayman", "بهاء": "Bahaa", "الدين": "Eldin", "عيد": "Eid", "حميده": "Hamida",
      "حميدة": "Hamida", "دياب": "Diab", "فاطمة": "Fatma", "سارة": "Sara", "منى": "Mona", "مريم": "Mariam", "يوسف": "Youssef",
      "خالد": "Khaled", "عمرو": "Amr", "عمر": "Omar", "طارق": "Tarek", "شريف": "Sherif", "ياسر": "Yasser", "كريم": "Karim",
      "رشا": "Rasha", "يسري": "Yosry", "يسرى": "Yosry", "اسماعيل": "Ismail", "إسماعيل": "Ismail", "شهد": "Shahd",
      "السيد": "Elsayed", "عبد": "Abdel", "الواحد": "Wahed", "جمال": "Gamal", "لمياء": "Lamiaa", "حلمي": "Helmy", "حلمى": "Helmy",
      "ريحان": "Rehan", "محجوب": "Mahgoub"
    },

    transliterateArabicNameToEn: function (name) {
      if (!name) return "";
      const charMap = {
        'أ': 'A', 'إ': 'E', 'ا': 'A', 'آ': 'A', 'ب': 'B', 'ت': 'T', 'ث': 'Th',
        'ج': 'G', 'ح': 'H', 'خ': 'Kh', 'د': 'D', 'ذ': 'Z', 'ر': 'R', 'ز': 'Z',
        'س': 'S', 'ش': 'Sh', 'ص': 'S', 'ض': 'D', 'ط': 'T', 'ظ': 'Z', 'ع': 'A',
        'غ': 'Gh', 'ف': 'F', 'ق': 'Q', 'ك': 'K', 'ل': 'L', 'م': 'M', 'ن': 'N',
        'ه': 'H', 'و': 'W', 'ي': 'Y', 'ى': 'A', 'ة': 'a', 'ئ': 'e', 'ء': 'a'
      };

      const words = name.trim().split(/\s+/);
      const enWords = words.map(w => {
        const cleanW = w.replace(/[\u064B-\u065F\u0670ـ]/g, "");
        if (this.arabicToEnglishNamesDict[cleanW]) {
          return this.arabicToEnglishNamesDict[cleanW];
        }
        let trans = "";
        for (let i = 0; i < cleanW.length; i++) {
          const c = cleanW[i];
          trans += charMap[c] || c;
        }
        return trans.charAt(0).toUpperCase() + trans.slice(1).toLowerCase();
      });

      return enWords.join(" ");
    },

    deduceBirthAndGender: function (nid, p = {}) {
      const clean = String(nid || "").replace(/[٠-٩۰-۹]/g, digit => {
        const code = digit.charCodeAt(0);
        return String(code >= 0x06F0 ? code - 0x06F0 : code - 0x0660);
      }).replace(/\D/g, "");
      let isFemale = null;
      let dobAr = p.dob || "-";
      let dobEn = p.dob || "-";
      let birthPlaceAr = "-";
      let birthPlaceEn = "-";
      let isAbroad = false;

      if (clean.length === 14) {
        const centuryDigit = parseInt(clean.charAt(0), 10);
        const yearPrefix = centuryDigit === 2 ? "19" : centuryDigit === 3 ? "20" : "19";
        const year = yearPrefix + clean.substring(1, 3);
        const month = parseInt(clean.substring(3, 5), 10);
        const day = parseInt(clean.substring(5, 7), 10);

        dobAr = `${day} / ${month} / ${year}`;
        dobEn = `${day} / ${month} / ${year}`;

        const govCode = clean.substring(7, 9);
        if (govCode === "88") isAbroad = true;

        const govInfo = this.governoratesDB[govCode] || { ar: "غير محدد", en: "Not specified" };
        birthPlaceAr = isAbroad ? govInfo.ar : `محافظة / ${govInfo.ar}`;
        birthPlaceEn = govInfo.en;

        const genderDigit = parseInt(clean.charAt(12), 10);
        isFemale = (genderDigit % 2 === 0);
      }

      if (p.birthCountry && p.birthCountry !== "مصر") {
        isAbroad = true;
        birthPlaceAr = p.birthCountry;
        birthPlaceEn = this.countriesMap[p.birthCountry] || p.birthCountry;
      }

      return {
        isFemale,
        genderAr: isFemale === null ? "غير محدد" : (isFemale ? "أنثى" : "ذكر"),
        titlePrefixAr: isFemale === null ? "الطالب/الطالبة / " : (isFemale ? "المهندسة / " : "المهندس / "),
        degObtainedAr: isFemale === null ? "مقيد/مقيدة لدرجة" : (isFemale ? "مقيدة لدرجة" : "مقيد لدرجة"),
        passedPhraseAr: isFemale === null ? "* وقد اجتاز/اجتازت بنجاح المقررات الخاصة لدرجة" : (isFemale ? "* وقد اجتازت سيادتها بنجاح المقررات الخاصة لدرجة" : "* وقد اجتاز سيادته بنجاح المقررات الخاصة لدرجة"),
        nationalityAr: clean.length === 14 ? (isFemale ? "مصرية" : "مصري") : "غير محددة",
        nationalityEn: clean.length === 14 ? "Egyptian" : "Not specified",
        titlePrefixEn: isFemale === null ? "Candidate: " : "Engineer : ",
        dobAr,
        dobEn,
        birthPlaceAr,
        birthPlaceEn,
        isAbroad
      };
    },

    getLetterGradeFromGPA: function (gpaStr) {
      const g = parseFloat(gpaStr);
      if (isNaN(g)) return "-";
      if (g >= 4.0) return "A";
      if (g >= 3.7) return "A-";
      if (g >= 3.3) return "B+";
      if (g >= 3.0) return "B";
      if (g >= 2.7) return "B-";
      if (g >= 2.3) return "C+";
      if (g >= 2.0) return "C";
      if (g >= 1.7) return "C-";
      if (g >= 1.3) return "D+";
      if (g >= 1.0) return "D";
      return "F";
    }
  };

  const AcademicNLP = {
    normalize: function (text) {
      if (!text) return "";
      return String(text).trim().toLowerCase()
        .replace(/[\u064B-\u065F\u0670ـ]/g, "")
        .replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي")
        .replace(/[^\w\s\u0600-\u06FF]/gi, " ").replace(/\s+/g, " ");
    },

    similarity: function (str1, str2) {
      const s1 = this.normalize(str1);
      const s2 = this.normalize(str2);
      // Empty course names must never count as a semantic match.
      if (!s1 || !s2) return 0;
      if (s1 === s2) return 1.0;
      if (s1.includes(s2) || s2.includes(s1)) return 0.85;
      const cleanWord = w => (w.startsWith("ال") && w.length > 3 ? w.substring(2) : w);
      const words1 = new Set(s1.split(" ").map(cleanWord));
      const words2 = new Set(s2.split(" ").map(cleanWord));
      let intersection = 0;
      words1.forEach(w => { if (words2.has(w)) intersection++; });
      return (2.0 * intersection) / (words1.size + words2.size || 1);
    },

    detectDepartmentKey: function (deptName, bylaws) {
      if (!deptName || !String(deptName).trim()) return "";
      let bestKey = "";
      let maxScore = -1;
      for (const key of Object.keys(bylaws)) {
        if (!bylaws[key]?.courses) continue;
        const nameAr = bylaws[key].name_ar || "";
        const nameEn = bylaws[key].name_en || "";
        const score = Math.max(this.similarity(deptName, nameAr), this.similarity(deptName, nameEn));
        if (score > maxScore) { maxScore = score; bestKey = key; }
      }
      return maxScore >= 0.35 ? bestKey : "";
    },

    findCourseInBylaws: function (code, subject) {
      const normCode = (code || "").replace(/\s+/g, "").toLowerCase();
      const normSubject = this.normalize(subject);

      for (const key of Object.keys(bylawsDB)) {
        const list = bylawsDB[key]?.courses || [];
        for (const c of list) {
          const cAr = (c.code_ar || "").replace(/\s+/g, "").toLowerCase();
          const cEn = (c.code_en || "").replace(/\s+/g, "").toLowerCase();
          if ((normCode && (normCode === cAr || normCode === cEn)) || this.similarity(normSubject, c.subject_ar) > 0.7) {
            return c;
          }
        }
      }
      return null;
    },

    gradePoints: {
      "A+": 4.0, "A": 4.0, "A-": 3.7, "B+": 3.3, "B": 3.0, "B-": 2.7,
      "C+": 2.3, "C": 2.0, "C-": 1.7, "D+": 1.3, "D": 1.0, "F": 0.0
    },

    auditGPA: function (coursesList, reportedGpaStr) {
      if (!coursesList || coursesList.length === 0) return { status: "unknown", message: "لا مواد" };
      let totalPts = 0, totalHrs = 0;
      coursesList.forEach(c => {
        const h = parseFloat(c.hours) || 3.0;
        const p = this.gradePoints[c.grade?.trim().toUpperCase()];
        if (p !== undefined) { totalPts += p * h; totalHrs += h; }
      });
      if (totalHrs === 0) return { status: "unknown", message: "لا ساعات" };
      const comp = (totalPts / totalHrs).toFixed(2);
      const rep = parseFloat(reportedGpaStr);
      if (isNaN(rep)) return { status: "calculated", computedGPA: comp, message: `المحسوب: ${comp}` };
      const diff = Math.abs(parseFloat(comp) - rep);
      return diff <= 0.06 
        ? { status: "valid", computedGPA: comp, message: `مطابق حسابياً (${comp}) ✓` }
        : { status: "mismatch", computedGPA: comp, message: `تنبيه: مسجل ${rep} / فعلي ${comp}` };
    },

    cleanThesisTitle: function (title) {
      if (!title) return "";
      return title.trim()
        .replace(/^(?:بشأن|موضوع البحث|موضوع الرسالة|عنوان الرسالة|المذكرة الخاصة بـ)[\s:]*/g, "")
        .replace(/\s+([،,.؛:])/g, "$1").replace(/([،,.؛:])(?=[^\s])/g, "$1 ")
        .replace(/[\"“”«»]/g, "").replace(/\b(و\s+و)\b/g, "و").replace(/\s+/g, " ").trim();
    },

    smartCropPhoto: function (imgElement, targetWidth = 240, targetHeight = 300) {
      const canvas = document.createElement("canvas");
      canvas.width = targetWidth;
      canvas.height = targetHeight;
      const ctx = canvas.getContext("2d");
      const origW = imgElement.naturalWidth || imgElement.width;
      const origH = imgElement.naturalHeight || imgElement.height;
      const targetRatio = targetWidth / targetHeight;
      const origRatio = origW / origH;
      let sW, sH, sX, sY;

      if (origRatio > targetRatio) {
        sH = origH; sW = origH * targetRatio; sX = (origW - sW) / 2; sY = 0;
      } else {
        sW = origW; sH = origW / targetRatio; sX = 0; sY = (origH - sH) * 0.15;
      }
      ctx.drawImage(imgElement, sX, sY, sW, sH, 0, 0, targetWidth, targetHeight);
      return canvas.toDataURL("image/jpeg", 0.92);
    }
  };

  function toEasternArabicNumerals(str) {
    if (!str && str !== 0) return "";
    const easternDigits = ['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'];
    return String(str).replace(/[0-9]/g, w => easternDigits[+w]);
  }

  function formatArabicDate(dateStr) {
    if (!dateStr || dateStr.trim() === "" || dateStr === "-") return "";
    const westernDate = String(dateStr).replace(/[٠-٩۰-۹]/g, digit => {
      const code = digit.charCodeAt(0);
      return String(code >= 0x06F0 ? code - 0x06F0 : code - 0x0660);
    });
    const cleanStr = westernDate.replace(/[^\d\/\-]/g, " ").trim();
    const parts = cleanStr.split(/[\/\-\s]+/).filter(Boolean);
    if (parts.length === 3) {
      let d, m, y;
      if (parts[0].length === 4) { y = parts[0]; m = parts[1]; d = parts[2]; }
      else { d = parts[0]; m = parts[1]; y = parts[2]; }
      return `${toEasternArabicNumerals(d)} / ${toEasternArabicNumerals(m)} / ${toEasternArabicNumerals(y)}`;
    }
    return toEasternArabicNumerals(dateStr);
  }

  function formatEnglishDate(dateStr) {
    if (!dateStr || dateStr.trim() === "" || dateStr === "-") return "";
    const cleanStr = dateStr.replace(/[^\d\/\-]/g, " ").trim();
    const parts = cleanStr.split(/[\/\-\s]+/).filter(Boolean);
    if (parts.length === 3) {
      let d, m, y;
      if (parts[0].length === 4) { y = parts[0]; m = parts[1]; d = parts[2]; }
      else { d = parts[0]; m = parts[1]; y = parts[2]; }
      return `${parseInt(d,10)} / ${parseInt(m,10)} / ${y}`;
    }
    return dateStr;
  }

  // =========================================================================
  // تحميل اللائحة
  // =========================================================================
  async function fetchBylawsDatabase() {
    try {
      const fileUrl = chrome.runtime.getURL("bylaws.json");
      const resp = await fetch(fileUrl);
      const json = await resp.json();

      bylawsDB = {};
      Object.keys(json).forEach(k => {
        if (json[k] && json[k].courses && Array.isArray(json[k].courses)) {
          bylawsDB[k] = json[k];
        }
      });

      selBylaw.innerHTML = Object.keys(bylawsDB).map(key => {
        const ar = bylawsDB[key].name_ar || key;
        return `<option value="${key}">${ar}</option>`;
      }).join("");

      refreshSearchDatalist();
      autoSyncBylawWithStudentDept();
    } catch (err) {
      console.error("خطأ باللوائح:", err);
    }
  }

  function refreshSearchDatalist() {
    const selectedKey = selBylaw.value;
    const courses = bylawsDB[selectedKey]?.courses || [];

    dlCourses.innerHTML = courses.map(c => {
      const code = c.code_ar || c.code_en || "";
      const subj = c.subject_ar || c.subject_en || "";
      const codeEn = c.code_en ? ` (${c.code_en})` : "";
      return `<option value="${code} - ${subj}${codeEn}"></option>`;
    }).join("");

    inputSearchCourse.value = "";
  }

  selBylaw.addEventListener("change", refreshSearchDatalist);
  fetchBylawsDatabase();

  function autoSyncBylawWithStudentDept() {
    chrome.storage.local.get(["cuStudentRecord"], (st) => {
      const rec = st.cuStudentRecord || {};
      if (rec.department && Object.keys(bylawsDB).length > 0) {
        const detectedKey = AcademicNLP.detectDepartmentKey(rec.department, bylawsDB);
        if (detectedKey && selBylaw.value !== detectedKey) {
          selBylaw.value = detectedKey;
          refreshSearchDatalist();
        }
      }
    });
  }

  btnAddCourse.addEventListener("click", () => {
    const val = inputSearchCourse.value.trim();
    if (!val) return;
    const selectedKey = selBylaw.value;
    const courses = bylawsDB[selectedKey]?.courses || [];
    let matched = null;

    const normInput = val.replace(/\s+/g, "").toLowerCase();
    for (const c of courses) {
      const cAr = (c.code_ar || "").replace(/\s+/g, "").toLowerCase();
      const cEn = (c.code_en || "").replace(/\s+/g, "").toLowerCase();
      if ((cAr && normInput.includes(cAr)) || (cEn && normInput.includes(cEn)) || AcademicNLP.similarity(val, c.subject_ar) > 0.4) {
        matched = c;
        break;
      }
    }

    let selectedCode = "", selectedSubject = "", selectedCodeEn = "", selectedSubjectEn = "", selectedHours = "3.0";

    if (matched) {
      selectedCode = matched.code_ar || matched.code_en;
      selectedSubject = matched.subject_ar || matched.subject_en;
      selectedCodeEn = matched.code_en || matched.code_ar;
      selectedSubjectEn = matched.subject_en || matched.subject_ar;
      selectedHours = matched.hours || "3.0";
    } else {
      const parts = val.split("-");
      selectedCode = parts[0].trim();
      selectedSubject = (parts[1] || parts[0]).trim();
      selectedCodeEn = selectedCode;
      selectedSubjectEn = selectedSubject;
    }

    const grade = selGrade.value;
    chrome.storage.local.get(["cuStudentRecord"], (st) => {
      let rec = st.cuStudentRecord || {};
      const targetArray = activeStage === "master" ? "masterCourses" : "phdCourses";
      if (!rec[targetArray]) rec[targetArray] = [];
      rec[targetArray] = rec[targetArray].filter(c => c.code !== selectedCode && c.code_en !== selectedCodeEn);
      rec[targetArray].push({
        code: selectedCode,
        subject: selectedSubject,
        code_en: selectedCodeEn,
        subject_en: selectedSubjectEn,
        hours: selectedHours,
        grade
      });
      chrome.storage.local.set({ cuStudentRecord: rec }, () => {
        renderUI();
        inputSearchCourse.value = "";
      });
    });
  });

  function removeCourseAt(idx) {
    chrome.storage.local.get(["cuStudentRecord"], (st) => {
      let rec = st.cuStudentRecord || {};
      const targetArray = activeStage === "master" ? "masterCourses" : "phdCourses";
      if (rec[targetArray]) {
        rec[targetArray].splice(idx, 1);
        chrome.storage.local.set({ cuStudentRecord: rec }, renderUI);
      }
    });
  }

  btnTabMaster.addEventListener("click", () => {
    activeStage = "master";
    btnTabMaster.classList.add("active");
    btnTabPhD.classList.remove("active");
    renderUI();
  });

  btnTabPhD.addEventListener("click", () => {
    activeStage = "phd";
    btnTabPhD.classList.add("active");
    btnTabMaster.classList.remove("active");
    renderUI();
  });

  // =========================================================================
  // تحديث واجهة المستخدم
  // =========================================================================
  function renderUI() {
    chrome.storage.local.get(["cuStudentRecord"], (res) => {
      const data = res.cuStudentRecord || {};
      const p = data.personal || {};
      const masterList = data.masterCourses || [];
      const phdList = data.phdCourses || [];

      if (!stageInitialized && data.detectedLatestStage === "phd") {
        activeStage = "phd";
        btnTabPhD.classList.add("active");
        btnTabMaster.classList.remove("active");
        stageInitialized = true;
      }

      const activeList = activeStage === "master" ? masterList : phdList;
      const reportedGpa = activeStage === "master" ? (data.masterGpa || "-") : (data.phdGpa || "-");
      const regDate = activeStage === "master" ? (data.masterRegDate || "-") : (data.phdRegDate || "-");

      countMaster.textContent = masterList.length;
      countPhD.textContent = phdList.length;

      const birthAndGender = LogicEngine.deduceBirthAndGender(p.nationalId, p);
      const studentName = p.arName || data.studentName;

      let studentNameEn = p.enName || data.studentNameEn;
      if (studentNameEn) {
        studentNameEn = LogicEngine.toTitleCase(studentNameEn);
      } else if (studentName) {
        studentNameEn = LogicEngine.transliterateArabicNameToEn(studentName);
      }

      const auditResult = AcademicNLP.auditGPA(activeList, reportedGpa);
      gpaAuditChip.textContent = auditResult.message;
      gpaAuditChip.className = auditResult.status === "mismatch" ? "audit-chip mismatch" : "audit-chip ok";

      const effectiveGpa = auditResult.computedGPA || reportedGpa;
      const gpaNum = parseFloat(effectiveGpa) || 0;
      const deservesHonors = (gpaNum >= 3.65);
      honorsBadge.textContent = deservesHonors ? "★ مستحق لمرتبة الشرف" : "بدون مرتبة شرف";

      const deptKey = AcademicNLP.detectDepartmentKey(data.department, bylawsDB);
      const deptAr = (bylawsDB[deptKey]?.name_ar || data.department || "-").replace(/^قسم\s+/, "");
      const deptEn = (bylawsDB[deptKey]?.name_en || data.department || "-").replace(/\s+Department$/i, "");

      let reasoningHtml = `<div class="reasoning-item" style="color:#1d4ed8;font-weight:bold;">🏢 القسم المعتمد: ${deptAr}</div>`;
      reasoningHtml += `<div class="reasoning-item" style="color:#047857;font-weight:bold;">👤 الجنس: ${birthAndGender.genderAr} | الميلاد: ${birthAndGender.dobAr} (${birthAndGender.birthPlaceAr})</div>`;
      reasoningHtml += `<div class="reasoning-item" style="color:#b45309;font-weight:bold;">⚖️ التقييم: ${deservesHonors ? "معدل ممتاز مع مرتبة الشرف" : "مستوفٍ للمتطلبات"}</div>`;
      reasoningItems.innerHTML = reasoningHtml;

      const polishedThesis = AcademicNLP.cleanThesisTitle(data.thesis?.arThesis || "");

      if (studentName) {
        dispName.innerHTML = `${birthAndGender.titlePrefixAr}<b>${studentName}</b> <br><small style="color:#2563eb; font-weight:bold;">(Engineer : ${studentNameEn})</small>`;
        dispNid.textContent = p.nationalId || "-";
        dispGov.textContent = birthAndGender.birthPlaceAr;
        dispDept.textContent = deptAr;
        dispSubDept.innerHTML = `<span class="badge-subdept">${deptEn}</span>`;
        dispThesis.textContent = polishedThesis || "لا يوجد (فارغ)";
        dispGpa.textContent = reportedGpa;
        dispRegDate.textContent = formatArabicDate(regDate);

        badgeStatus.textContent = "البيانات مكتملة ومفحوصة ✓";
        badgeStatus.className = "status ok";
      } else {
        dispName.textContent = "افتح صفحة الطالب وسيتولى المحرك التصنيف...";
        dispNid.textContent = "-";
        dispGov.textContent = "-";
        dispDept.textContent = "-";
        dispSubDept.innerHTML = `<span class="badge-subdept">-</span>`;
        dispThesis.textContent = "-";
        dispGpa.textContent = "-";
        dispRegDate.textContent = "-";
        badgeStatus.textContent = "في انتظار فحص الصفحات";
        badgeStatus.className = "status sync";
      }

      if (activeList.length > 0) {
        coursesTableBody.innerHTML = activeList.map((c, i) => `
          <tr>
            <td style="font-weight:bold; color:#1a4a2a;">${c.code_ar || c.code}</td>
            <td>${c.subject_ar || c.subject}</td>
            <td style="text-align:center;">${c.hours}</td>
            <td style="font-weight:bold; text-align:center;">${c.grade}</td>
            <td style="text-align:center;"><button class="btn-remove" data-index="${i}">×</button></td>
          </tr>
        `).join("");

        coursesTableBody.querySelectorAll(".btn-remove").forEach(b => {
          b.onclick = (e) => {
            const index = parseInt(e.target.getAttribute("data-index"), 10);
            removeCourseAt(index);
          };
        });
      } else {
        coursesTableBody.innerHTML = `<tr><td colspan="5" style="text-align: center; color: #94a3b8; padding: 15px;">لا توجد مقررات مسجلة لهذه المرحلة</td></tr>`;
      }

      if (data.photo) {
        avatarBox.innerHTML = `<img src="${data.photo}">`;
      } else {
        avatarBox.innerHTML = `<span style="font-size:9px;color:#94a3b8;">صورة</span>`;
      }
    });
  }

  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === "local" && changes.cuStudentRecord) {
      renderUI();
    }
  });

  avatarBox.addEventListener("click", () => photoInput.click());
  photoInput.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const img = new Image();
      img.onload = () => {
        const croppedPhoto = AcademicNLP.smartCropPhoto(img, 240, 300);
        chrome.storage.local.get(["cuStudentRecord"], (st) => {
          const rec = st.cuStudentRecord || {};
          rec.photo = croppedPhoto;
          chrome.storage.local.set({ cuStudentRecord: rec }, renderUI);
        });
      };
      img.src = evt.target.result;
    };
    reader.readAsDataURL(file);
  });

  btnClear.addEventListener("click", () => {
    chrome.storage.local.remove(["cuStudentRecord"], () => {
      dispName.textContent = "-";
      dispNid.textContent = "-";
      dispGov.textContent = "-";
      dispDept.textContent = "-";
      dispSubDept.innerHTML = `<span class="badge-subdept">-</span>`;
      dispThesis.textContent = "-";
      dispGpa.textContent = "-";
      dispRegDate.textContent = "-";
      countMaster.textContent = "0";
      countPhD.textContent = "0";
      coursesTableBody.innerHTML = `<tr><td colspan="5" style="text-align: center; color: #94a3b8; padding: 15px;">تم مسح السجل بالكامل. افتح الصفحات لجلب طالب جديد.</td></tr>`;
      avatarBox.innerHTML = `<span style="font-size:9px;color:#94a3b8;">صورة</span>`;
      reasoningItems.innerHTML = "في انتظار فحص الصفحات...";
      honorsBadge.textContent = "-";
      badgeStatus.textContent = "تم المسح بنجاح ✓";
      badgeStatus.className = "status sync";
      stageInitialized = false;
    });
  });

  // إعادة الفحص دون إعادة حقن content.js؛ هذا يمنع تكرار MutationObserver.
  btnReSync.addEventListener("click", async () => {
    badgeStatus.textContent = "⚡ جاري فحص الصفحة والإطارات...";
    badgeStatus.className = "status sync";

    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab?.id) throw new Error("لا توجد علامة تبويب نشطة");

      await chrome.scripting.executeScript({
        target: { tabId: tab.id, allFrames: true },
        func: () => window.dispatchEvent(new Event("cu:rescan"))
      });

      // يتيح لمحرك الاستخراج إنهاء القراءة وحفظ السجل قبل تحديث الواجهة.
      await new Promise(resolve => setTimeout(resolve, 450));
      autoSyncBylawWithStudentDept();
      renderUI();
      badgeStatus.textContent = "اكتمل الفحص وتحديث البيانات ✓";
      badgeStatus.className = "status ok";
    } catch (error) {
      console.error("فشل إعادة الفحص:", error);
      badgeStatus.textContent = "تعذر فحص هذه الصفحة؛ افتح صفحة الجامعة وحاول مجدداً";
      badgeStatus.className = "status sync";
    }
  });

  // =========================================================================
  // بناء الوثائق (بدون كلمة "جامعة القاهرة" في الشريط العلوي، Bold، متوافقة مع Word)
  // =========================================================================
  function renderOfficialPreview(docType) {
    chrome.storage.local.get(["cuStudentRecord"], (res) => {
      const d = res.cuStudentRecord || {};
      const p = d.personal || {};
      const th = d.thesis || {};

      const courses = activeStage === "master" ? (d.masterCourses || []) : (d.phdCourses || []);
      const gpa = activeStage === "master" ? (d.masterGpa || "-") : (d.phdGpa || "-");
      const studentNameAr = p.arName || d.studentName || "";
      const savedStudentNameEn = p.enName || d.studentNameEn || "";
      if ((printLanguage === "ar" && !studentNameAr.trim()) ||
          (printLanguage === "en" && !studentNameAr.trim() && !savedStudentNameEn.trim())) {
        alert("لا يوجد اسم طالب كافٍ لإصدار الشهادة باللغة المختارة. افتح صفحة الطالب وأعد الفحص.");
        return;
      }

      let studentNameEn = savedStudentNameEn;
      if (studentNameEn) {
        studentNameEn = LogicEngine.toTitleCase(studentNameEn);
      } else {
        studentNameEn = LogicEngine.transliterateArabicNameToEn(studentNameAr);
      }

      const thesisAr = AcademicNLP.cleanThesisTitle(th.arThesis || "");
      const thesisEn = th.enThesis || thesisAr;

      const birthAndGender = LogicEngine.deduceBirthAndGender(p.nationalId, p);

      const deptKey = AcademicNLP.detectDepartmentKey(d.department, bylawsDB);
      const deptAr = (bylawsDB[deptKey]?.name_ar || d.department || "غير محدد").replace(/^قسم\s+/, "");
      const deptEn = (bylawsDB[deptKey]?.name_en || d.department || "Not specified").replace(/\s+Department$/i, "");

      const audit = AcademicNLP.auditGPA(courses, gpa);
      const effGpa = audit.computedGPA || gpa;
      const letterGrade = effGpa !== "-" ? LogicEngine.getLetterGradeFromGPA(effGpa) : "-";

      const photoHtml = d.photo 
        ? `<img src="${d.photo}" width="92" height="112" style="width:92px; height:112px; object-fit:cover;">` 
        : `<div style="font-size:11px; color:#999; text-align:center; padding-top:45px;">صورة</div>`;

      if (printLanguage === "en") {
        renderEnglishDocument(docType, {
          d, p, th, courses, gpa: effGpa, letterGrade, deptEn,
          studentNameEn, thesisEn, photoHtml, birthAndGender
        });
      } else {
        renderArabicDocument(docType, {
          d, p, th, courses, gpa: effGpa, letterGrade, deptAr,
          studentNameAr, thesisAr, photoHtml, birthAndGender
        });
      }
    });
  }

  // =========================================================================
  // القوالب العربية (بدون كلمة "جامعة القاهرة" في الأعلى، الصورة على اليسار، Bold)
  // =========================================================================
  function renderArabicDocument(docType, ctx) {
    const bg = ctx.birthAndGender;
    const today = new Date();
    const printDate = toEasternArabicNumerals(`${today.getFullYear()}/${today.getMonth() + 1}/${today.getDate()}`);
    const dobFormatted = toEasternArabicNumerals(bg.dobAr);
    const nidFormatted = toEasternArabicNumerals(ctx.p.nationalId || "-");

    const facDate = formatArabicDate(ctx.th.facultyApprovalDate || "");
    const univDate = formatArabicDate(ctx.th.universityApprovalDate || "");

    const degTitle = activeStage === "master" ? "ماجستير العلوم" : "دكتوراه الفلسفة";
    const degWord = activeStage === "master" ? "الماجستير" : "الدكتوراه";
    const certSubHeader = activeStage === "master" ? "شهادة مقررات ماجستير" : "شهادة مقررات دكتوراه";

    // ترويسة بدون كلمة جامعة القاهرة، الصورة على اليسار
    const headerAr = `
      <table dir="ltr" width="100%" border="0" cellpadding="0" cellspacing="0" style="width:100%; border-collapse:collapse; border:none; margin-bottom:14px;">
        <tr>
          <td width="110" align="center" valign="top" style="width:110px; text-align:center; vertical-align:top; border:none; padding:0;">
            <div class="photo-frame">${ctx.photoHtml}</div>
          </td>
          <td align="center" valign="middle" style="text-align:center; vertical-align:middle; border:none; padding:14pt 0 0 0;">
            <div style="font-size:24pt; font-weight:bold;">${certSubHeader}</div>
          </td>
          <td width="110" style="width:110px; border:none; padding:0;">&nbsp;</td>
        </tr>
      </table>`;

    let documentBody = "";

    if (docType === 1) {
      documentBody = `
        <div class="cert-sheet-outer" style="font-weight:bold;">
          ${headerAr}

          <table dir="rtl" width="100%" border="0" cellpadding="0" cellspacing="0" style="width:100%; border-collapse:collapse; border:none; font-size:15pt; font-weight:bold; line-height:2.0; margin-top:12pt;">
            <tr>
              <td colspan="3" style="border:none; padding:2pt 0; font-weight:bold;">تشهد كلية الهندسة بأن ${bg.titlePrefixAr}${ctx.studentNameAr}.</td>
            </tr>
            <tr>
              <td width="38%" style="width:38%; border:none; padding:2pt 0; font-weight:bold;">من مواليد : ${dobFormatted}</td>
              <td width="24%" align="center" style="width:24%; border:none; padding:2pt 0; text-align:center; font-weight:bold;">قسم / -</td>
              <td width="38%" align="left" style="width:38%; border:none; padding:2pt 0; text-align:left; font-weight:bold;">${bg.birthPlaceAr}</td>
            </tr>
            <tr>
              <td colspan="2" style="border:none; padding:2pt 0; font-weight:bold;">الرقم القومي : ${nidFormatted}</td>
              <td align="left" style="border:none; padding:2pt 0; text-align:left; font-weight:bold;">الجنسية / ${bg.nationalityAr}</td>
            </tr>
          </table>

          <div style="text-align:center; margin:18pt 0; font-weight:bold;">
            <div style="font-size:15.5pt; font-weight:bold;">${bg.degObtainedAr}</div>
            <div style="font-size:17pt; font-weight:bold; margin:6pt 0;">
              ${degTitle} في ( ${ctx.deptAr} )
            </div>
            ${ctx.thesisAr ? `
              <div style="font-size:15.5pt; margin-top:10pt; font-weight:bold;">موضوع الرسالة</div>
              <div style="font-size:15pt; line-height:1.7; max-width:92%; margin:6pt auto; font-weight:bold;">
                " ${ctx.thesisAr} "
              </div>
            ` : `<div style="height: 25pt;"></div>`}
          </div>

          <div style="font-size:15pt; line-height:1.8; margin-top:14pt; font-weight:bold;">
            <div>بموافقة مجلس الكلية في : ${facDate}</div>
            <div>بموافقة رئيس الجامعة في : ${univDate}</div>
          </div>

          <div style="font-size:14.5pt; margin-top:14pt; font-weight:bold;">
            وقد تحررت هذه الشهادة بناءً على الطلب المقدم للكلية.
          </div>

          <table dir="rtl" width="100%" border="0" cellpadding="0" cellspacing="0" style="width:100%; border-collapse:collapse; border:none; margin-top:20pt; text-align:center; font-size:14pt; font-weight:bold;">
            <tr>
              <td width="33%" align="center" style="width:33%; border:none; font-weight:bold;">المختص</td>
              <td width="33%" align="center" style="width:33%; border:none; font-weight:bold;">مدير الإدارة</td>
              <td width="34%" align="center" style="width:34%; border:none; font-weight:bold;">ق.ب.عميد الكلية</td>
            </tr>
            <tr style="height:35pt;"><td style="border:none;">&nbsp;</td><td style="border:none;">&nbsp;</td><td style="border:none;">&nbsp;</td></tr>
            <tr>
              <td align="center" style="border:none; font-weight:bold;">أ / هناء حمدى</td>
              <td align="center" style="border:none; font-weight:bold;">أ / هند الاسيوطى</td>
              <td align="center" style="border:none; font-weight:bold;">أ.د / محمد شوقي سعد</td>
            </tr>
          </table>

          <div style="font-size:12pt; text-align:right; margin-right:18pt; margin-top:12pt; font-weight:bold;">
            تحريراً فى : ${printDate}
          </div>
          <div style="text-align:center; font-size:13.5pt; margin-top:25pt; font-weight:bold;">221733</div>
        </div>`;
    } else {
      const coursesRows = ctx.courses.map(c => 
        `<tr>
          <td align="right" style="text-align:right; padding:2pt 0; border:none; font-weight:bold;">= ${c.subject_ar || c.subject}</td>
          <td width="15%" align="center" style="text-align:center; padding:2pt 0; border:none; width:15%; direction:ltr; font-weight:bold;">${c.grade}</td>
        </tr>`
      ).join("") || `<tr><td align="right" style="text-align:right; border:none; font-weight:bold;">= لا توجد مقررات مسجلة</td><td align="center" style="text-align:center; border:none;">-</td></tr>`;

      documentBody = `
        <div class="cert-sheet-outer" style="font-weight:bold;">
          ${headerAr}

          <table dir="rtl" width="100%" border="0" cellpadding="0" cellspacing="0" style="width:100%; border-collapse:collapse; border:none; font-size:13.5pt; font-weight:bold; line-height:1.55; margin-top:8pt;">
            <tr>
              <td colspan="2" style="border:none; padding:2pt 0; font-weight:bold;"> ${bg.titlePrefixAr}${ctx.studentNameAr}.</td>
            </tr>
            <tr>
              <td width="55%" style="width:55%; border:none; padding:2pt 0; font-weight:bold;">من مواليد : ${dobFormatted}</td>
              <td width="45%" align="left" style="width:45%; border:none; padding:2pt 0; text-align:left; font-weight:bold;">${bg.birthPlaceAr}</td>
            </tr>
            <tr>
              <td style="border:none; padding:2pt 0; font-weight:bold;">الرقم القومي : ${nidFormatted}</td>
              <td align="left" style="border:none; padding:2pt 0; text-align:left; font-weight:bold;">الجنسية / ${bg.nationalityAr}</td>
            </tr>
            <tr>
              <td colspan="2" style="border:none; padding:2pt 0; font-weight:bold;">${bg.degObtainedAr} ${degTitle} في / " ${ctx.deptAr} "</td>
            </tr>
            ${docType === 3 && ctx.thesisAr ? `
            <tr>
              <td colspan="2" style="border:none; padding:2pt 0; font-weight:bold;">موضوع البحث: " ${ctx.thesisAr} "</td>
            </tr>` : ''}
            <tr>
              <td colspan="2" style="border:none; padding:2pt 0; font-weight:bold;">تاريخ القيد بالكلية : ${facDate}  </td>
            </tr>
             <tr>
              <td colspan="2" style="border:none; padding:2pt 0; font-weight:bold;">تاريخ موافقة رئيس الجامعة : ${univDate} </td>
            </tr>

            <tr>
              <td colspan="2" style="border:none; padding:3pt 0 0 0; font-weight:bold;">${bg.passedPhraseAr} ${degWord} وفيما يلي بيانها :-</td>
            </tr>
          </table>

          <table dir="rtl" width="100%" border="0" cellpadding="0" cellspacing="0" style="width:100%; border-collapse:collapse; margin:8pt 0; font-size:13pt; font-weight:bold;">
            <thead>
              <tr>
                <th align="right" style="text-align:right; padding:3pt 0; text-decoration:underline; border:none; font-weight:bold;">المقررات</th>
                <th width="15%" align="center" style="text-align:center; padding:3pt 0; text-decoration:underline; border:none; width:15%; font-weight:bold;">التقدير</th>
              </tr>
            </thead>
            <tbody>
              ${coursesRows}
              <tr>
                <td align="right" style="text-align:right; padding-top:5pt; border-top:1.5px solid #000; font-weight:bold;">= المعدل /</td>
                <td align="center" style="text-align:center; padding-top:5pt; border-top:1.5px solid #000; font-weight:bold; direction:ltr;">(${ctx.gpa}) ${ctx.letterGrade}</td>
              </tr>
            </tbody>
          </table>

          <div style="font-size:13pt; margin-top:6pt; font-weight:bold;">وقد تحررت هذه الشهادة بناءً على الطلب المقدم للكلية</div>

          <table dir="rtl" width="100%" border="0" cellpadding="0" cellspacing="0" style="width:100%; border-collapse:collapse; border:none; margin-top:12pt; text-align:center; font-size:13pt; font-weight:bold;">
            <tr>
              <td width="33%" align="center" style="width:33%; border:none; font-weight:bold;">المختص</td>
              <td width="33%" align="center" style="width:33%; border:none; font-weight:bold;">مدير الإدارة</td>
              <td width="34%" align="center" style="width:34%; border:none; font-weight:bold;">ق.ب.عميد الكلية</td>
            </tr>
            <tr style="height:28pt;"><td style="border:none;">&nbsp;</td><td style="border:none;">&nbsp;</td><td style="border:none;">&nbsp;</td></tr>
            <tr>
              <td align="center" style="border:none; font-weight:bold;">أ / هناء حمدى</td>
              <td align="center" style="border:none; font-weight:bold;">أ / هند الاسيوطى</td>
              <td align="center" style="border:none; font-weight:bold;">أ.د / محمد شوقي سعد</td>
            </tr>
          </table>

          <div style="font-size:11.5pt; text-align:right; margin-right:12pt; margin-top:6pt; font-weight:bold;">تحريراً فى : ${printDate}</div>

          <table dir="ltr" width="100%" border="0" cellpadding="0" cellspacing="0" style="width:100%; border-collapse:collapse; border:none; margin-top:12pt;">
            <tr>
              <td width="45%" valign="bottom" style="width:45%; border:none; vertical-align:bottom; padding:0;">
                <table class="grades-scale-table" width="100%" border="1" style="width:100%; border-collapse:collapse;">
                  <tr><th colspan="6" align="left" style="text-align:left; border:none; font-size:8.5pt; font-weight:bold;">*Table of Grades</th></tr>
                  <tr><th>A+</th><th>A</th><th>A-</th><th>B+</th><th>B</th><th>B-</th></tr>
                  <tr><td>(4.00)</td><td>(4.00)</td><td>(3.70)</td><td>(3.30)</td><td>(3.00)</td><td>(2.70)</td></tr>
                </table>
              </td>
              <td width="10%" align="center" valign="bottom" style="width:10%; border:none; text-align:center; vertical-align:bottom; font-weight:bold; font-size:11pt;">
                
              </td>
              <td width="45%" valign="bottom" style="width:45%; border:none; vertical-align:bottom; padding:0;">
                <table class="grades-scale-table" width="100%" border="1" style="width:100%; border-collapse:collapse;">
                  <tr><th>C+</th><th>C</th><th>C-</th><th>D+</th><th>D</th><th>F</th></tr>
                  <tr><td>(2.30)</td><td>(2.00)</td><td>(1.70)</td><td>(1.30)</td><td>(1.00)</td><td>(0.00)</td></tr>
                </table>
              </td>
            </tr>
          </table>
        </div>`;
    }

    openPreviewTab(documentBody, "ar", ctx.studentNameAr);
  }

  // =========================================================================
  // القوالب الإنجليزية (بدون كلمة "جامعة القاهرة" في الأعلى، الصورة على اليسار، Bold)
  // =========================================================================
  function renderEnglishDocument(docType, ctx) {
    const bg = ctx.birthAndGender;
    const degTitleEn = activeStage === "master" ? "MASTER OF SCIENCE" : "DOCTOR OF PHILOSOPHY";
    const nidEn = ctx.p.nationalId || "-";

    const today = new Date();
    const issueDate = `${today.getDate()} / ${today.getMonth() + 1} / ${today.getFullYear()}`;
    const facDateEn = formatEnglishDate(ctx.th.facultyApprovalDate || "");
    const univDateEn = formatEnglishDate(ctx.th.universityApprovalDate || "");

    // ترويسة بدون كلمة جامعة القاهرة، الصورة على اليسار
    const headerEn = `
      <table dir="ltr" width="100%" border="0" cellpadding="0" cellspacing="0" style="width:100%; border-collapse:collapse; border:none; margin-bottom:14px;">
        <tr>
          <td width="110" align="center" valign="top" style="width:110px; text-align:center; vertical-align:top; border:none; padding:0;">
            <div class="photo-frame">${ctx.photoHtml}</div>
          </td>
          <td align="center" valign="middle" style="text-align:center; vertical-align:middle; border:none; padding:14pt 0 0 0;">
            <div style="font-size:19pt; font-weight:bold; font-family:Arial, sans-serif;text-decoration: underline;">TO WHOM IT MAY CONCERN</div>
          </td>
          <td width="110" style="width:110px; border:none; padding:0;">&nbsp;</td>
        </tr>
      </table>`;

    let documentBody = "";

    if (docType === 1) {
      documentBody = `
        <div class="cert-sheet-outer" style="direction:ltr; text-align:left; font-family:'Times New Roman', serif; font-style:italic; font-weight:bold;">
          ${headerEn}

          <table dir="ltr" width="100%" border="0" cellpadding="0" cellspacing="0" style="width:100%; border-collapse:collapse; border:none; font-size:13pt; font-weight:bold; font-style:italic; line-height:1.85; margin-top:14pt;">
            <tr>
              <td colspan="2" style="border:none; padding:2pt 0; font-weight:bold;"></td>
            </tr>
            <tr>
              <td colspan="2" style="border:none; padding:2pt 0; font-weight:bold;">${bg.titlePrefixEn}${ctx.studentNameEn}.</td>
            </tr>
            <tr>
              <td width="55%" style="width:55%; border:none; padding:2pt 0; font-weight:bold;">Born on : ${bg.dobEn}</td>
              <td width="45%" align="right" style="width:45%; border:none; padding:2pt 0; text-align:right; font-weight:bold;">at : ${bg.birthPlaceEn}</td>
            </tr>
            <tr>
              <td style="border:none; padding:2pt 0; font-weight:bold;">ID : ${nidEn}</td>
              <td align="right" style="border:none; padding:2pt 0; text-align:right; font-weight:bold;">Nationality : ${bg.nationalityEn}</td>
            </tr>
            <tr>
              <td colspan="2" style="border:none; padding:2pt 0; font-weight:bold;">Is registered on : ${facDateEn} (Faculty) – ${univDateEn} (University)</td>
            </tr>
          </table>

          <div style="text-align:center; margin:18pt 0; font-weight:bold;">
            <div style="font-size:16pt; font-weight:bold;">THE DEGREE OF</div>
            <div style="font-size:16.5pt; font-weight:bold; margin:6pt 0;">${degTitleEn}</div>
            <div style="font-size:14.5pt; font-weight:bold;">in</div>
            <div style="font-size:16.5pt; font-weight:bold; text-decoration:underline; margin-top:4pt;">
              ${ctx.deptEn}
            </div>
          </div>

          ${ctx.thesisEn ? `
            <div style="font-size:12.5pt; line-height:1.6; margin:12pt 0; font-weight:bold;">
              <span style="text-decoration:underline; font-weight:bold;">Thesis Title :</span>
              " ${ctx.thesisEn} "
            </div>
          ` : ''}

          <div style="font-size:12.5pt; margin-top:15pt; font-weight:bold;">
            This certificate has been issued upon the candidate's request
          </div>

          <table dir="ltr" width="100%" border="0" cellpadding="0" cellspacing="0" style="width:100%; border-collapse:collapse; border:none; margin-top:24pt; text-align:center; font-size:13pt; font-weight:bold;">
            <tr>
              <td width="33%" align="center" style="width:33%; border:none; font-weight:bold;">Registrar</td>
              <td width="33%" align="center" style="width:33%; border:none; font-weight:bold;">Manager</td>
              <td width="34%" align="center" style="width:34%; border:none; font-weight:bold;">A. Dean</td>
            </tr>
            <tr style="height:35pt;"><td style="border:none;">&nbsp;</td><td style="border:none;">&nbsp;</td><td style="border:none;">&nbsp;</td></tr>
            <tr>
              <td align="center" style="border:none; font-weight:bold;">Hanaa Hamdy</td>
              <td align="center" style="border:none; font-weight:bold;">Hend Elasuty</td>
              <td align="center" style="border:none; font-weight:bold;">Prof. Mohamed Shawky Saad</td>
            </tr>
          </table>

          <div style="font-size:10.5pt; text-align:left; margin-top:12pt; font-weight:bold;">Date : ${issueDate}</div>
          <div style="text-align:center; font-size:12pt; font-style:normal; margin-top:25pt; font-weight:bold;">221700</div>
        </div>`;
    } else {
      const coursesRowsEn = ctx.courses.map(c => {
        let subjEn = c.subject_en;
        if (!subjEn || subjEn === c.subject) {
          const found = AcademicNLP.findCourseInBylaws(c.code, c.subject);
          if (found && found.subject_en) subjEn = found.subject_en;
        }
        return `<tr>
          <td align="left" style="text-align:left; padding:2pt 0; border:none; font-weight:bold;">= ${subjEn || c.subject}</td>
          <td width="15%" align="center" style="text-align:center; padding:2pt 0; border:none; width:15%; font-weight:bold;">${c.grade}</td>
        </tr>`;
      }).join("") || `<tr><td colspan="2" align="left" style="text-align:left; border:none; font-weight:bold;">= No courses registered</td></tr>`;

      documentBody = `
        <div class="cert-sheet-outer" style="direction:ltr; text-align:left; font-family:'Times New Roman', serif; font-style:italic; font-weight:bold;">
          ${headerEn}

          <table dir="ltr" width="100%" border="0" cellpadding="0" cellspacing="0" style="width:100%; border-collapse:collapse; border:none; font-size:12pt; font-weight:bold; font-style:italic; line-height:1.55; margin-top:8pt;">
            <tr>
              <td colspan="2" style="border:none; padding:1.5pt 0; font-weight:bold;"></td>
            </tr>
            <tr>
              <td colspan="2" style="border:none; padding:1.5pt 0; font-weight:bold;">${bg.titlePrefixEn}${ctx.studentNameEn}.</td>
            </tr>
            <tr>
              <td width="55%" style="width:55%; border:none; padding:1.5pt 0; font-weight:bold;">Born on : ${bg.dobEn}</td>
              <td width="45%" align="right" style="width:45%; border:none; padding:1.5pt 0; text-align:right; font-weight:bold;">at : ${bg.birthPlaceEn}</td>
            </tr>
            <tr>
              <td style="border:none; padding:1.5pt 0; font-weight:bold;">ID : ${nidEn}</td>
              <td align="right" style="border:none; padding:1.5pt 0; text-align:right; font-weight:bold;">Nationality : ${bg.nationalityEn}</td>
            </tr>
            <tr>
              <td colspan="2" style="border:none; padding:1.5pt 0; font-weight:bold;">Is registered on : ${facDateEn} (Faculty) – ${univDateEn} (University)</td>
            </tr>
          </table>

          <div style="text-align:center; margin:10pt 0; font-weight:bold;">
            <div style="font-size:14.5pt; font-weight:bold;">FOR THE DEGREE OF</div>
            <div style="font-size:15pt; font-weight:bold; margin:3pt 0;">${degTitleEn}</div>
            <div style="font-size:13pt; font-weight:bold;">in</div>
            <div style="font-size:15pt; font-weight:bold; text-decoration:underline; margin-top:3pt;">
              ${ctx.deptEn}
            </div>
          </div>

          ${docType === 3 && ctx.thesisEn ? `
            <div style="font-size:11.5pt; line-height:1.45; margin-bottom:6pt; font-weight:bold;">
              <span style="text-decoration:underline; font-weight:bold;">Thesis Title :</span>
              " ${ctx.thesisEn} "
            </div>
          ` : ''}

          <div style="font-size:12pt; margin-bottom:4pt; font-weight:bold;">
            The candidate has successfully completed the following courses :-
          </div>

          <table dir="ltr" width="100%" border="0" cellpadding="0" cellspacing="0" style="width:100%; border-collapse:collapse; font-size:11.5pt; font-style:normal; font-weight:bold;">
            <thead>
              <tr>
                <th align="left" style="text-align:left; text-decoration:underline; padding:2.5pt 0; border:none; font-style:italic; font-weight:bold;">COURSE</th>
                <th width="15%" align="center" style="text-align:center; text-decoration:underline; padding:2.5pt 0; border:none; width:15%; font-style:italic; font-weight:bold;">GRADE</th>
              </tr>
            </thead>
            <tbody>
              ${coursesRowsEn}
              <tr>
                <td align="left" style="text-align:left; padding-top:5pt; border-top:1.5px solid #000; font-weight:bold; font-style:italic;">= GPA :</td>
                <td align="center" style="text-align:center; padding-top:5pt; border-top:1.5px solid #000; font-weight:bold;">${ctx.letterGrade} (${ctx.gpa})</td>
              </tr>
            </tbody>
          </table>

          <div style="font-size:11.5pt; margin-top:8pt; font-weight:bold;">
            This certificate has been issued upon the candidate's request.
          </div>

          <table dir="ltr" width="100%" border="0" cellpadding="0" cellspacing="0" style="width:100%; border-collapse:collapse; border:none; margin-top:14pt; text-align:center; font-size:12pt; font-weight:bold;">
            <tr>
              <td width="33%" align="center" style="width:33%; border:none; font-weight:bold;">Registrar</td>
              <td width="33%" align="center" style="width:33%; border:none; font-weight:bold;">Manager</td>
              <td width="34%" align="center" style="width:34%; border:none; font-weight:bold;">A. Dean</td>
            </tr>
            <tr style="height:28pt;"><td style="border:none;">&nbsp;</td><td style="border:none;">&nbsp;</td><td style="border:none;">&nbsp;</td></tr>
            <tr>
              <td align="center" style="border:none; font-weight:bold;">Hanaa Hamdy</td>
              <td align="center" style="border:none; font-weight:bold;">Hend Elasuty</td>
              <td align="center" style="border:none; font-weight:bold;">Prof. Mohamed Shawky Saad</td>
            </tr>
          </table>

          <div style="font-size:10pt; text-align:left; margin-top:6pt; font-weight:bold;">Date : ${issueDate}</div>

          <table dir="ltr" width="100%" border="0" cellpadding="0" cellspacing="0" style="width:100%; border-collapse:collapse; border:none; margin-top:14pt; font-style:normal;">
            <tr>
              <td width="47%" valign="bottom" style="width:47%; border:none; vertical-align:bottom; padding:0;">
            
              </td>
              <td width="8%" style="width:8%; border:none;">&nbsp;</td>
              <td width="45%" valign="bottom" style="width:45%; border:none; vertical-align:bottom; padding:0;">
                <table class="grades-scale-table" width="100%" border="1" style="width:100%; border-collapse:collapse;">
                  <tr><th>A</th><th>A-</th><th>B+</th><th>B</th><th>B-</th><th>C+</th><th>C</th><th>D+</th><th>D</th><th>F</th></tr>
                  <tr><td>(4.00)</td><td>(3.70)</td><td>(3.30)</td><td>(3.00)</td><td>(2.70)</td><td>(2.30)</td><td>(2.00)</td><td>(1.30)</td><td>(1.00)</td><td>(0.00)</td></tr>
                </table>
              </td>
            </tr>
          </table>
        </div>`;
    }

    openPreviewTab(documentBody, "en", ctx.studentNameEn);
  }

  function openPreviewTab(contentHtml, lang, candidateName) {
    const isRtl = lang === "ar";
    const dir = isRtl ? "rtl" : "ltr";
    const safeDocName = (candidateName || "Document").replace(/[\/\\?%*:|"<>]/g, '_');

    chrome.storage.local.set({
      cuPreviewDocument: {
        html: contentHtml,
        lang: lang,
        dir: dir,
        isRtl: isRtl,
        fileName: safeDocName
      }
    }, () => {
      chrome.tabs.create({ url: chrome.runtime.getURL("preview.html") });
    });
  }

  btnPrintCert.addEventListener("click", () => renderOfficialPreview(1));
  btnPrintTranscript.addEventListener("click", () => renderOfficialPreview(2));
  btnPrintFull.addEventListener("click", () => renderOfficialPreview(3));

  renderUI();
  
  
  // =========================================================================
  // Copyright Protection (Encrypted / Popup Interface Only)
  // =========================================================================
  const _0x9f1a = [3, 70, 74, 85, 84, 30, 5, 127, 68, 74, 77, 73, 74, 80, 73, 5, 118, 68, 84, 64, 65, 5, 127, 68, 74, 77, 73, 74, 80, 73, 5, 118, 68, 68, 65, 5, 89, 5, 100, 73, 73, 5, 119, 76, 74, 77, 81, 86, 5, 119, 64, 86, 64, 87, 83, 64, 65];
  const _cTag = document.createElement("div");
  _cTag.style.cssText = "text-align:center;font-size:9.5px;color:#64748b;padding:6px 0 2px 0;margin-top:6px;direction:ltr;font-family:Arial,sans-serif;font-weight:600;letter-spacing:0.4px;user-select:none;opacity:0.85;";
  _cTag.innerHTML = _0x9f1a.map(_b => String.fromCharCode(_b ^ 37)).join("");
  document.body.appendChild(_cTag);
  
  
  
});