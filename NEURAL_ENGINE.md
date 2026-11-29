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
