document.addEventListener("DOMContentLoaded", () => {
  const sheet = document.getElementById("documentSheet");
  const btnEdit = document.getElementById("btnToggleEdit");
  const editBadge = document.getElementById("editStatusBadge");
  const btnWord = document.getElementById("btnExportWord");
  const btnPrint = document.getElementById("btnDoPrint");

  let docMeta = { lang: "ar", dir: "rtl", isRtl: true, fileName: "Certificate" };
  let isEditing = false;

  chrome.storage.local.get(["cuPreviewDocument"], (res) => {
    const data = res.cuPreviewDocument;
    if (!data) {
      sheet.innerHTML = "<p style='text-align:center;color:red;'>لا توجد بيانات للعرض. ارجع للإضافة واختر نوع الشهادة.</p>";
      return;
    }

    docMeta = data;
    document.documentElement.setAttribute("dir", data.dir);
    document.documentElement.setAttribute("lang", data.lang);
    document.body.className = data.isRtl ? "lang-ar" : "lang-en";
    sheet.innerHTML = data.html;
  });

  // زر التعديل / غلق التعديل
  btnEdit.addEventListener("click", () => {
    isEditing = !isEditing;
    sheet.setAttribute("contenteditable", isEditing ? "true" : "false");
    if (isEditing) {
      sheet.classList.add("editing-active");
      btnEdit.innerHTML = "🔒 غلق التعديل";
      btnEdit.style.background = "#d97706";
      editBadge.textContent = "✏️ وضع التعديل مفعل: انقر على أي نص لتعديله";
      editBadge.style.color = "#fcd34d";
      sheet.focus();
    } else {
      sheet.classList.remove("editing-active");
      btnEdit.innerHTML = "✏️ تعديل";
      btnEdit.style.background = "#475569";
      editBadge.textContent = "(تم إغلاق وضع التعديل؛ التغييرات الحالية متاحة للتصدير والطباعة)";
      editBadge.style.color = "#86efac";
    }
  });

  // زر تصدير ملف Word (.doc) مطابق تماماً للصفحة
  btnWord.addEventListener("click", () => {
    const sheetHtml = sheet.innerHTML;
    const fontCss = docMeta.isRtl ? "'Traditional Arabic', Arial, serif" : "'Times New Roman', Times, serif";

    const header = `<!DOCTYPE html>
<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
<head>
<meta charset='utf-8'>
<title>${docMeta.fileName}</title>
<!--[if gte mso 9]>
<xml>
  <w:WordDocument>
    <w:View>Print</w:View>
    <w:Zoom>100</w:Zoom>
    <w:DoNotOptimizeForBrowser/>
  </w:WordDocument>
</xml>
<![endif]-->
<style>
  @page Section1 {
    size: 210mm 297mm;
    margin: 10mm 14mm 10mm 14mm;
    mso-header-margin: 8mm;
    mso-footer-margin: 8mm;
  }
  div.Section1 { page: Section1; }
  body {
    font-family: ${fontCss};
    direction: ${docMeta.dir};
    font-weight: bold;
    color: #000000;
    margin: 0;
  }
  table { border-collapse: collapse; }
  .photo-frame {
    width: 92px; height: 112px; border: 1px solid #999; text-align: center; background: #f8fafc;
  }
  .grades-scale-table {
    border-collapse: collapse; font-family: Arial, sans-serif; font-size: 8.5pt; text-align: center; font-weight: bold;
  }
  .grades-scale-table th, .grades-scale-table td {
    border: 1px solid #555; padding: 2px 3px; font-weight: bold;
  }
</style>
</head>
<body dir='${docMeta.dir}'>
<div class='Section1'>`;

    const footer = `</div></body></html>`;

    const blob = new Blob(['\ufeff' + header + sheetHtml + footer], {
      type: 'application/msword;charset=utf-8'
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${docMeta.fileName}.doc`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  // زر الطباعة
  btnPrint.addEventListener("click", () => {
    window.print();
  });
});