# محرك التصنيف العصبي المحلي

## الهدف
إضافة طبقة تصنيف عصبي صغيرة لترجيح عناصر صفحات الجامعة التي تحتوي على:
- الاسم العربي
- الاسم الإنجليزي
- الرقم القومي
- دولة / محافظة الميلاد

## طريقة العمل
1. يقرأ المحرك خصائص عناصر النموذج الظاهرة وغير المخفية التي يسمح بها مسار الاستخراج الحالي: نوع العنصر، الاسم، المعرّف، التسمية المرتبطة به، وشكل القيمة.
2. يحول هذه الإشارات إلى 14 سمة رقمية.
3. يستخدم شبكة عصبية أمامية صغيرة (طبقة مخفية واحدة من 9 وحدات) بأربعة مخارج.
4. يتعلم من الإشارات الواضحة الموجودة في الصفحة نفسها (Weak Supervision)، ثم يرتب المرشحين حسب الاحتمال.
5. لا يكتب نتيجة منخفضة الثقة، ولا يستبدل نتيجة استخرجتها القواعد الحالية. القواعد الحالية تظل مسار الأمان الاحتياطي.

## الخصوصية والأداء
- لا توجد اتصالات إنترنت أو API أو تنزيل أوزان.
- لا تُرسل بيانات الطالب إلى أي خادم.
- التدريب محلي داخل سياق الصفحة ويعاد عند تغير مجموعة الحقول.
- حجم المحرك صغير ولا يحتاج TensorFlow أو WebAssembly.

## حدود الدقة
هذا مصنف عصبي خفيف متكيف مع إشارات الصفحة، وليس نموذج لغة كبيراً مدرباً مسبقاً. جودة النتائج تعتمد على وضوح تسميات الحقول وتنوع تخطيطات صفحات الجامعة. يجب اختباره على صفحات فعلية متعددة، بما فيها صفحات الطلاب الوافدين والنوافذ المنبثقة والإطارات.

## الاختبار
تم التحقق من:
- سلامة بناء JavaScript للمحرك وملف الاستخراج.
- صحة JSON الخاص بالـ manifest وترتيب تحميل المحرك قبل content.js.
- اختبار اصطناعي بأربعة حقول واضحة (عربي، إنجليزي، رقم قومي، دولة ميلاد)؛ صنف النموذج الحقول الأربعة بثقة تجاوزت 95% في هذه العينة.

لم يتم بعد إجراء اختبار ميداني على حسابات أو سجلات الجامعة الحقيقية؛ لذلك لا تمثل نتيجة العينة الاصطناعية ضماناً لنسبة الدقة الواقعية.


## Academic transcript intelligence (v0.2.0)
The classifier now also recognizes:
- Master's and PhD transcript headers.
- First and second semester headings.
- GPA labels and registration-date rows.
- Course-table columns (code, subject, hours, grade) and course rows.
- Arabic and English thesis-title labels.
- Faculty and university approval lines.

The transcript extractor uses these predictions only as high-confidence hints. It preserves the existing rule-based extraction, uses neural column recovery only when a recognized course row has missing/shifted values, and annotates course records with a detected semester where available. Arabic-Indic and Persian digits are normalized before date/GPA parsing.

## Regression tests
Run `node tests/neural-engine.test.js` from the repository root. The test covers 16 academic label classes and the four personal-data field classes. These are synthetic fixtures; real-world accuracy still requires validation against representative university transcript pages.


## Multi-engine lossless extraction (v44.0)

This branch layers three local engines over the previous neural classifier:

1. **Raw DOM evidence capture** (`capture-engine.js`): records the complete page text (including hidden DOM text), all form controls including hidden inputs, select options, table rows/cells, headings/labels, source URL and capture counts.
2. **Ensemble classifier** (`ensemble-engine.js`): combines domain-specific Arabic/English phrase rules, the compact neural classifier and table-header context. It returns confidence, alternative classes and evidence sources rather than silently choosing among close candidates.
3. **Non-destructive reconciliation** (`reconcile-engine.js`): merges new values without clearing existing non-empty values, records disagreements in `extractionConflicts`, and preserves repeated course attempts / same-code rows using row identity.

### Persistence and race prevention
- `background.js` serializes extraction commits from multiple frames to prevent read-modify-write races in Chrome storage.
- The printable student record remains in `chrome.storage.local` under `cuStudentRecord`.
- Raw page evidence is stored separately in extension IndexedDB (`CUAcademicEvidence`), keyed by source URL and frame key. It includes table cell text and the full DOM text snapshot; it is not sent to a remote server.
- The content script continues to use the existing deterministic extraction as the primary path. Ensemble hints are supplemental, and alternate transcript table layouts can be recognized through course-row signals.

### Validation
Run:
```sh
node tests/neural-engine.test.js
node tests/multi-engine.test.js
```
The multi-engine regression test covers 9 semantic classifications, raw hidden-text/table capture, conflict recording, and preservation of repeated attempts. These tests use synthetic fixtures. They do not establish a real-world accuracy percentage or guarantee extraction from every site layout, image-only PDF, canvas, inaccessible cross-origin frame, or scanned document. Review the extraction evidence and conflict list against real university pages before production use.
