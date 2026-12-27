/**
 * Demo seed for معمل. Runs once, when the database is empty.
 * Delete data/mamal.db to get this state back.
 */
import { db, run, one, tx } from "./db.mjs";
import { hashPassword } from "./auth.mjs";

const PW = "mamal1234";

const users = [
  ["usr-1", "نورا حسن", "Noura Hassan", "noura.hassan@cu.edu.eg", "client", "جامعة القاهرة — ماجستير كيمياء", "Cairo University — MSc Chemistry", "القاهرة", "Cairo", "+201001234567", "active", "2026-02-11", 0, 0, "باحثة ماجستير في كيمياء المواد، أعمل على أكاسيد الفلزات المطعمة.", "MSc researcher in materials chemistry working on doped metal oxides.", "", 0, "NH"],
  ["usr-2", "معمل النيل للتحاليل التحليلية", "Nile Analytical Lab", "labs@nile-analytical.com", "lab", "الدقي، الجيزة", "Dokki, Giza", "الجيزة", "Giza", "+20237491002", "active", "2023-05-02", 4.8, 128, "معمل معتمد أيزو 17025 لتحليل المواد والبوليمرات. XRD وSEM وFTIR.", "ISO 17025 accredited materials lab. XRD, SEM and FTIR.", "xrd,sem,ftir", 1, "NA"],
  ["usr-3", "أحمد فتحي", "Ahmed Fathy", "ahmed.fathy@asu.edu.eg", "client", "جامعة عين شمس — دكتوراه", "Ain Shams University — PhD", "القاهرة", "Cairo", "+201122334455", "active", "2026-04-19", 0, 0, "طالب دكتوراه أعمل على مواد تخزين الطاقة.", "PhD student working on energy storage materials.", "", 0, "AF"],
  ["usr-4", "د. ياسمين عادل", "Dr. Yasmin Adel", "y.adel@aucegypt.edu", "client", "الجامعة الأمريكية — هيئة تدريس", "AUC — Faculty", "القاهرة", "Cairo", "+201005566778", "active", "2025-11-03", 0, 0, "أستاذ مساعد كيمياء بيئية، أراقب المعادن الثقيلة في المياه.", "Assistant professor of environmental chemistry, monitoring heavy metals in water.", "", 0, "YA"],
  ["usr-5", "مصطفى كامل", "Mostafa Kamel", "m.kamel@evapharma.com", "client", "إيفا فارما — إدارة الجودة", "Eva Pharma — Quality", "القاهرة", "Cairo", "+201233445566", "active", "2025-09-14", 0, 0, "مسؤول جودة، أحتاج تحاليل معتمدة لملفات الدواء.", "Quality manager needing accredited testing for drug files.", "", 0, "MK"],
  ["usr-6", "رانيا صبحي", "Rania Sobhy", "r.sobhy@elsewedy.com", "client", "السويدي للكابلات — البحث والتطوير", "Elsewedy Cables — R&D", "القاهرة", "Cairo", "+201099887766", "active", "2026-01-22", 0, 0, "مهندسة مواد في فريق البحث والتطوير.", "Materials engineer in the R&D team.", "", 0, "RS"],
  ["usr-7", "مركز القاهرة للمواد", "Cairo Materials Centre", "lab@cairo-materials.com", "lab", "المهندسين، الجيزة", "Mohandessin, Giza", "الجيزة", "Giza", "+20233012345", "active", "2024-02-08", 4.6, 74, "تحليل حراري وبنية مواد، مع أجهزة TGA وXRD.", "Thermal analysis and materials structure, TGA and XRD.", "xrd,tga,sem", 1, "CM"],
  ["usr-8", "معمل الإسكندرية للكيمياء التحليلية", "Alexandria Analytical Chemistry Lab", "info@alex-analytical.com", "lab", "سموحة، الإسكندرية", "Smouha, Alexandria", "الإسكندرية", "Alexandria", "+2034288123", "active", "2023-10-30", 4.7, 96, "كروماتوغرافيا سائلة وقياس عناصر بالبلازما، معتمد أيزو 17025.", "HPLC and ICP-OES, ISO 17025 accredited.", "hplc,icp,ftir", 1, "AL"],
  ["usr-9", "إدارة معمل", "Mamal Admin", "admin@mamal.eg", "admin", "معمل — المنصة", "Mamal — platform", "القاهرة", "Cairo", "+20227000000", "active", "2023-01-01", 0, 0, "فريق إدارة المنصة.", "Platform operations team.", "", 0, "MA"],
  ["usr-10", "مختبر الدلتا للبوليمرات", "Delta Polymer Lab", "hello@delta-polymer.com", "lab", "المنصورة، الدقهلية", "Mansoura, Dakahlia", "المنصورة", "Mansoura", "+20502334455", "active", "2024-06-17", 4.5, 51, "متخصص في البوليمرات والأغشية، FTIR وTGA وتوزيع حجم الجزيئات.", "Polymers and membranes: FTIR, TGA and particle size.", "ftir,tga,psd", 1, "DP"],
  ["usr-11", "معمل الطاقة والبطاريات", "Energy & Battery Lab", "lab@energy-cells.eg", "lab", "مدينة زويل، الجيزة", "Zewail City, Giza", "الجيزة", "Giza", "+20238555000", "active", "2024-09-05", 4.9, 63, "قياسات كهروكيميائية للبطاريات والمكثفات، CV وEIS.", "Electrochemical testing for batteries and supercapacitors: CV and EIS.", "cv,icp,psd", 1, "EB"],
  ["usr-12", "عمر زكي", "Omar Zaki", "omar.zaki@nu.edu.eg", "client", "جامعة النيل — بكالوريوس صيدلة", "Nile University — Pharmacy", "الجيزة", "Giza", "+201177665544", "active", "2026-08-30", 0, 0, "طالب صيدلة، مشروع تخرج عن التحليل الحراري للأدوية.", "Pharmacy student, graduation project on thermal analysis of drugs.", "", 0, "OZ"]
];

const tests = [
  ["test-xrd", "XRD", "حيود الأشعة السينية", "X-ray diffraction", "materials", "عينة", "sample", 1800, 5, "تحديد الأطوار البلورية وحجم الحبيبات من نمط الحيود.", "Phase identification and crystallite size from the diffraction pattern."],
  ["test-sem", "SEM", "الميكروسكوب الإلكتروني الماسح", "Scanning electron microscopy", "materials", "عينة", "sample", 2400, 6, "صور سطحية بدقة عالية مع تحليل EDX للعناصر.", "High-resolution surface imaging with EDX elemental analysis."],
  ["test-ftir", "FTIR", "طيف الأشعة تحت الحمراء", "FTIR spectroscopy", "chemistry", "عينة", "sample", 900, 3, "تحديد المجموعات الوظيفية والروابط في العينة.", "Identification of functional groups and bonds."],
  ["test-hplc", "HPLC", "الكروماتوغرافيا السائلة عالية الأداء", "HPLC", "pharma", "عينة", "sample", 1200, 4, "فصل وتقدير المركبات في الخلائط الدوائية.", "Separation and quantification of compounds in drug mixtures."],
  ["test-cv", "CV", "الفحص الفولتامتري الدوري", "Cyclic voltammetry", "energy", "خلية", "cell", 750, 3, "قياس سلوك الأكسدة والاختزال وسعة الشحنة.", "Redox behaviour and charge capacity measurement."],
  ["test-tga", "TGA", "التحليل الحراري الوزني", "Thermogravimetric analysis", "materials", "عينة", "sample", 1500, 4, "فقد الوزن مع الحرارة وثبات المركب.", "Weight loss versus temperature and thermal stability."],
  ["test-icp", "ICP-OES", "التحليل الطيفي بالبلازما", "ICP-OES", "chemistry", "عينة", "sample", 2200, 7, "قياس العناصر الثقيلة والفلزات بتركيزات منخفضة.", "Trace and heavy-metal quantification at low concentrations."],
  ["test-psd", "PSD", "توزيع حجم الجزيئات", "Particle size distribution", "pharma", "عينة", "sample", 850, 2, "توزيع الحبيبات بالليزر لمعلّقات ومساحيق.", "Laser diffraction sizing for suspensions and powders."]
];

const requests = [
  ["req-1", "usr-1", "تحليل XRD لعينات أكسيد الزنك المطعم", "XRD analysis of doped zinc oxide samples", "مسحوق أكسيد الزنك", "Zinc oxide powder", "أربع عينات ZnO مطعمة بفضة بنسب 1% و3% و5% و7%، محضّرة بالهلام. أحتاج نمط حيود كامل مع حساب حجم الحبيبات ومقارنة الأطوار.", "Four Ag-doped ZnO samples at 1, 3, 5 and 7%, sol-gel prepared. Need full diffraction patterns, crystallite size and phase comparison.", "test-xrd", 4, "عينة", "sample", "2027-01-10", 6000, 8000, "القاهرة", "Cairo", "open", "2026-12-20"],
  ["req-2", "usr-5", "قياس حجم الجزيئات لمعلّق دوائي", "Particle size measurement for a drug suspension", "معلّق دوائي", "Drug suspension", "اثنا عشر عينة من معلّق مضاد حيوي بثلاث دفعات، أحتاج D10 وD50 وD90 ومنحنى التوزيع لملف التسجيل.", "Twelve suspension samples from three batches. Need D10, D50, D90 and distribution curves for the registration file.", "test-psd", 12, "عينة", "sample", "2027-01-05", 9000, 12000, "القاهرة", "Cairo", "open", "2026-12-22"],
  ["req-3", "usr-6", "تحليل FTIR لشرائح بوليمر معاد تدويره", "FTIR analysis of recycled polymer sheets", "شرائح بوليمر", "Polymer sheets", "ثماني شرائح من PVC معاد تدويره من خط إنتاج جديد، أحتاج التأكد من عدم وجود إضافات ممنوعة.", "Eight recycled PVC sheets from a new line. Need to confirm no banned additives.", "test-ftir", 8, "عينة", "sample", "2026-12-24", 7000, 10000, "القاهرة", "Cairo", "awarded", "2026-12-02"],
  ["req-4", "usr-3", "دورة حرارية وكهروكيميائية لبطارية ليثيوم", "Thermal and electrochemical cycling of a lithium cell", "خلية بطارية", "Battery cell", "خلية واحدة من كاثود تجريبي، أحتاج CV وTGA لمقارنة الثبات الحراري مع الكاثود التجاري.", "One experimental cathode cell. Need CV and TGA to compare thermal stability with a commercial cathode.", "test-cv,test-tga", 2, "خلية", "cell", "2027-01-15", 5000, 7000, "القاهرة", "Cairo", "open", "2026-12-23"],
  ["req-5", "usr-4", "قياس العناصر الثقيلة في عينات مياه", "Heavy metal testing in water samples", "عينات مياه", "Water samples", "عشرون عينة من آبار ومنافذ صرف، أحتاج الرصاص والكادميوم والزرنيخ والزئبق بحدود كشف منخفضة.", "Twenty well and drain samples. Need Pb, Cd, As and Hg at low detection limits.", "test-icp", 20, "عينة", "sample", "2026-12-30", 40000, 48000, "الإسكندرية", "Alexandria", "awarded", "2026-11-28"],
  ["req-6", "usr-12", "تحليل حراري لمركب دوائي جديد", "Thermal analysis of a new drug compound", "مسحوق دوائي", "Drug powder", "ثلاث عينات من مركب جديد، أحتاج TGA لمعرفة الثبات الحراري ونسبة الرطوبة.", "Three samples of a new compound. Need TGA for thermal stability and moisture content.", "test-tga", 3, "عينة", "sample", "2027-01-08", 4000, 5500, "الجيزة", "Giza", "open", "2026-12-26"]
];

const bids = [
  ["bid-1", "req-1", "usr-2", 7200, 6, "نستخدم XRD بفلتر نحاسي ونعطيك الأنماط الخام مع تقرير حجم الحبيبات بطريقة شيرير.", "Cu-filtered XRD with raw patterns plus a Scherrer crystallite-size report.", '[{"ar":"تحضير وتشغيل","en":"Prep and run","amount":3600},{"ar":"تقرير","en":"Report","amount":3600}]', "sent", "2026-12-21"],
  ["bid-2", "req-1", "usr-7", 6900, 7, "الجهاز يغطي المدى كامل، ونضيف تحليل Rietveld لنسبة الأطوار.", "Our instrument covers the full range; Rietveld phase quantification included.", '[{"ar":"قياسات","en":"Measurements","amount":3450},{"ar":"تقرير","en":"Report","amount":3450}]', "sent", "2026-12-21"],
  ["bid-3", "req-1", "usr-10", 7800, 5, "لدينا أولوية تشغيل خلال 48 ساعة من الاستلام.", "Priority slot within 48 hours of receipt.", '[{"ar":"تشغيل","en":"Run","amount":3900},{"ar":"تقرير","en":"Report","amount":3900}]', "sent", "2026-12-22"],
  ["bid-4", "req-2", "usr-8", 10800, 4, "قياس بالليزر مع ثلاث قياسات لكل عينة وتقرير جاهز لملف التسجيل.", "Laser sizing, three runs per sample, report ready for the registration file.", '[{"ar":"قياسات","en":"Measurements","amount":5400},{"ar":"تقرير","en":"Report","amount":5400}]', "sent", "2026-12-23"],
  ["bid-5", "req-2", "usr-2", 11400, 5, "نضيف صور مجهرية للجزيئات مع منحنى التوزيع.", "Includes microscopy images alongside the distribution curves.", '[{"ar":"قياسات","en":"Measurements","amount":5700},{"ar":"تقرير","en":"Report","amount":5700}]', "sent", "2026-12-23"],
  ["bid-6", "req-3", "usr-10", 8800, 5, "ثمانية أطياف FTIR مع مقارنة بمكتبة الإضافات الممنوعة.", "Eight FTIR spectra compared against a banned-additives library.", '[{"ar":"تشغيل","en":"Run","amount":4400},{"ar":"تقرير","en":"Report","amount":4400}]', "won", "2026-12-03"],
  ["bid-7", "req-3", "usr-2", 9400, 4, "قياسات مع توقيع مسؤول الجودة على التقرير.", "Measurements with the quality manager signing the report.", '[{"ar":"تشغيل","en":"Run","amount":4700},{"ar":"تقرير","en":"Report","amount":4700}]', "lost", "2026-12-03"],
  ["bid-8", "req-4", "usr-11", 6200, 6, "CV بثلاث سرعات مسح وTGA في جو نيتروجين، مع تقرير مقارنة.", "CV at three scan rates and TGA under nitrogen, with a comparison report.", '[{"ar":"قياسات","en":"Measurements","amount":3100},{"ar":"تقرير","en":"Report","amount":3100}]', "sent", "2026-12-24"],
  ["bid-9", "req-5", "usr-8", 44000, 9, "عشرون عينة ICP-OES مع شهادة معايرة يومية وحدود كشف أقل من 1 ميكروجرام/لتر.", "Twenty ICP-OES samples, daily calibration certificate, detection limits under 1 µg/L.", '[{"ar":"هضم وقياس","en":"Digestion and run","amount":26400},{"ar":"تقرير معتمد","en":"Accredited report","amount":17600}]', "won", "2026-11-29"],
  ["bid-10", "req-5", "usr-11", 46500, 7, "نضيف QC داخلي لكل دفعة.", "Internal QC for every batch.", '[{"ar":"قياس","en":"Run","amount":23250},{"ar":"تقرير","en":"Report","amount":23250}]', "lost", "2026-11-29"],
  ["bid-11", "req-6", "usr-7", 4800, 4, "TGA بمنحنى مشتق DTG لثلاث عينات.", "TGA with derivative DTG curves for three samples.", '[{"ar":"قياس","en":"Run","amount":2400},{"ar":"تقرير","en":"Report","amount":2400}]', "sent", "2026-12-26"],
  ["bid-12", "req-6", "usr-10", 4300, 5, "سعر مناسب مع تقرير مختصر.", "Competitive price with a short report.", '[{"ar":"قياس","en":"Run","amount":2150},{"ar":"تقرير","en":"Report","amount":2150}]', "sent", "2026-12-27"]
];

const jobs = [
  ["job-1", "req-3", "usr-6", "usr-10", "تحليل FTIR لشرائح بوليمر معاد تدويره", "FTIR analysis of recycled polymer sheets", "active", 8800, "2026-12-04", "2027-01-04", 45, "2026-12-04"],
  ["job-2", "req-5", "usr-4", "usr-8", "قياس العناصر الثقيلة في عينات مياه", "Heavy metal testing in water samples", "active", 44000, "2026-11-30", "2027-01-09", 60, "2026-11-30"],
  ["job-3", null, "usr-1", "usr-2", "تحليل XRD لعينات أكسيد التيتانيوم", "XRD analysis of titanium dioxide samples", "delivered", 7200, "2026-11-10", "2026-12-05", 100, "2026-11-10"],
  ["job-4", null, "usr-3", "usr-7", "صور SEM لسطح قطب كربوني", "SEM imaging of a carbon electrode surface", "active", 12000, "2026-12-12", "2027-01-12", 30, "2026-12-12"],
  ["job-5", null, "usr-5", "usr-11", "قياس CV لخلية بطارية تجريبية", "CV measurement for a prototype battery cell", "in_review", 6200, "2026-12-08", "2027-01-06", 80, "2026-12-08"],
  ["job-6", null, "usr-1", "usr-2", "تحليل XRD لعينات أكسيد الزنك المطعم", "XRD analysis of doped zinc oxide samples", "active", 7200, "2026-12-18", "2027-01-14", 33, "2026-12-18"]
];

const milestones = [
  ["ms-1", "job-1", "استلام العينات وتشغيل FTIR", "Sample intake and FTIR run", 4400, "2026-12-15", "approved", 18, "استلام 8 شرائح، تشغيل 8 أطياف، حفظ النسخ الخام.", "Intake of 8 sheets, 8 spectra run, raw copies stored.", 1],
  ["ms-2", "job-1", "تحليل الأطياف ومقارنة المكتبة", "Spectra analysis and library match", 2600, "2026-12-27", "in_review", 12, "مقارنة مع 3 مكتبات إضافات وكتابة الملاحظات.", "Match against 3 additive libraries and write-up.", 2],
  ["ms-3", "job-1", "تقرير نهائي معتمد", "Accredited final report", 1800, "2027-01-04", "pending", 0, "تقرير PDF موقع من مسؤول الجودة.", "Signed PDF report from the quality manager.", 3],
  ["ms-4", "job-2", "هضم العينات", "Sample digestion", 26400, "2026-12-18", "approved", 26, "هضم 20 عينة مياه بطريقة EPA 3015A.", "Digestion of 20 water samples per EPA 3015A.", 1],
  ["ms-5", "job-2", "قياس ICP-OES", "ICP-OES run", 12000, "2027-01-02", "in_review", 16, "قياس Pb وCd وAs وHg مع شهادة معايرة.", "Pb, Cd, As and Hg run with calibration certificate.", 2],
  ["ms-6", "job-2", "تقرير معتمد", "Accredited report", 5600, "2027-01-09", "pending", 0, "تقرير معتمد أيزو 17025.", "ISO 17025 accredited report.", 3],
  ["ms-7", "job-3", "تشغيل XRD", "XRD run", 4800, "2026-11-20", "paid", 14, "تشغيل 4 عينات TiO2.", "4 TiO2 samples run.", 1],
  ["ms-8", "job-3", "تقرير حجم الحبيبات", "Crystallite size report", 2400, "2026-12-05", "paid", 8, "تقرير شيرير مع الأنماط الخام.", "Scherrer report with raw patterns.", 2],
  ["ms-9", "job-4", "تصوير SEM", "SEM imaging", 8000, "2026-12-30", "in_review", 10, "12 صورة بمقاييس مختلفة مع EDX.", "12 images at different magnifications with EDX.", 1],
  ["ms-10", "job-4", "تقرير الصور", "Imaging report", 4000, "2027-01-12", "pending", 0, "تقرير مختصر مع الصور الأصلية.", "Short report with original images.", 2],
  ["ms-11", "job-5", "قياسات CV", "CV measurements", 4000, "2026-12-20", "approved", 9, "ثلاث سرعات مسح، 20 دورة.", "Three scan rates, 20 cycles.", 1],
  ["ms-12", "job-5", "تقرير المقارنة", "Comparison report", 2200, "2027-01-06", "in_review", 6, "مقارنة مع كاثود تجاري.", "Comparison with a commercial cathode.", 2],
  ["ms-13", "job-6", "تشغيل العينات الأربع", "Running the four samples", 3600, "2026-12-24", "approved", 12, "تشغيل XRD للعينات 1–7% في مدى 10–80°.", "XRD run for samples 1–7% over 10–80°.", 1],
  ["ms-14", "job-6", "تقرير الحيود وحجم الحبيبات", "Diffraction report and crystallite size", 2400, "2027-01-05", "in_review", 9, "أنماط خام + حساب شيرير ومقارنة الأطوار.", "Raw patterns, Scherrer calculation and phase comparison.", 2],
  ["ms-15", "job-6", "مراجعة مع العميل", "Client review", 1200, "2027-01-14", "pending", 0, "مناقشة النتائج وأي إعادة قياس.", "Discussion of results and any re-runs.", 3]
];

const logs = [
  ["log-1", "job-1", "2026-12-05", "استلام العينات وترقيمها", "Sample intake and numbering", 3, 1, "approved", "2026-12-06"],
  ["log-2", "job-1", "2026-12-08", "تشغيل أطياف FTIR", "FTIR spectra run", 6, 1, "approved", "2026-12-09"],
  ["log-3", "job-1", "2026-12-10", "معالجة الأطياف", "Spectra processing", 4, 1, "approved", "2026-12-11"],
  ["log-4", "job-1", "2026-12-14", "مقارنة مع مكتبة الإضافات", "Library comparison", 5, 1, "approved", "2026-12-15"],
  ["log-5", "job-1", "2026-12-18", "كتابة مسودة التقرير", "Draft report writing", 4, 1, "approved", "2026-12-19"],
  ["log-6", "job-1", "2026-12-21", "مراجعة داخلية", "Internal review", 2, 1, "approved", "2026-12-22"],
  ["log-7", "job-1", "2026-12-26", "تعديلات بعد ملاحظات العميل", "Edits after client notes", 3, 1, "pending", null],
  ["log-8", "job-2", "2026-12-01", "استلام 20 عينة مياه", "Intake of 20 water samples", 2, 1, "approved", "2026-12-02"],
  ["log-9", "job-2", "2026-12-03", "هضم العينات", "Sample digestion", 8, 1, "approved", "2026-12-04"],
  ["log-10", "job-2", "2026-12-06", "تشغيل ICP-OES", "ICP-OES run", 10, 1, "approved", "2026-12-07"],
  ["log-11", "job-2", "2026-12-09", "معايرة وتحقق QC", "Calibration and QC check", 4, 1, "approved", "2026-12-10"],
  ["log-12", "job-2", "2026-12-16", "قياس الدفعة الثانية", "Second batch run", 6, 1, "approved", "2026-12-17"],
  ["log-13", "job-2", "2026-12-27", "كتابة التقرير", "Report writing", 5, 1, "pending", null],
  ["log-14", "job-4", "2026-12-13", "تحضير العينة وتغطيتها", "Sample prep and coating", 3, 1, "approved", "2026-12-14"],
  ["log-15", "job-4", "2026-12-15", "تصوير SEM", "SEM imaging", 5, 1, "approved", "2026-12-16"],
  ["log-16", "job-4", "2026-12-22", "تحليل EDX", "EDX analysis", 2, 1, "disputed", null],
  ["log-17", "job-5", "2026-12-10", "تجهيز الخلية", "Cell preparation", 3, 1, "approved", "2026-12-11"],
  ["log-18", "job-5", "2026-12-12", "قياسات CV", "CV measurements", 6, 1, "approved", "2026-12-13"],
  ["log-19", "job-6", "2026-12-19", "استلام العينات وترقيمها", "Sample intake and numbering", 2, 1, "approved", "2026-12-20"],
  ["log-20", "job-6", "2026-12-20", "تشغيل XRD", "XRD run", 6, 1, "approved", "2026-12-21"],
  ["log-21", "job-6", "2026-12-23", "معالجة الأنماط وحساب الحبيبات", "Pattern processing and crystallite size", 4, 1, "approved", "2026-12-24"],
  ["log-22", "job-6", "2026-12-26", "كتابة التقرير", "Report writing", 5, 1, "pending", null],
  ["log-23", "job-6", "2026-12-27", "مراجعة داخلية قبل التسليم", "Internal review before delivery", 2, 1, "pending", null]
];

const reports = [
  ["rep-1", "job-3", "تقرير XRD لعينات أكسيد التيتانيوم", "XRD report for titanium dioxide samples", 2, "2026-12-04", "delivered", "أربع عينات TiO2، الطور السائد أناتاز في ثلاث عينات والروتايل في العينة الرابعة. متوسط حجم الحبيبات 24 نانومتر.", "Four TiO2 samples: anatase dominant in three, rutile in the fourth. Mean crystallite size 24 nm.", '[{"name":"TiO2-XRD-patterns.pdf","kind":"pdf"},{"name":"TiO2-raw-data.zip","kind":"zip"}]', '[{"label":{"ar":"الطور السائد","en":"Dominant phase"},"value":{"ar":"أناتاز","en":"Anatase"}},{"label":{"ar":"حجم الحبيبات","en":"Crystallite size"},"value":{"ar":"24 nm","en":"24 nm"}},{"label":{"ar":"المدى","en":"2θ range"},"value":{"ar":"10–80°","en":"10–80°"}}]'],
  ["rep-2", "job-5", "تقرير CV لخلية بطارية تجريبية", "CV report for a prototype battery cell", 1, "2026-12-24", "delivered", "سعة 142 مللي أمبير/جرام عند 0.1C، وفقد 4% بعد 20 دورة.", "142 mAh/g at 0.1C, 4% loss after 20 cycles.", '[{"name":"CV-curves.pdf","kind":"pdf"}]', '[{"label":{"ar":"السعة","en":"Capacity"},"value":{"ar":"142 mAh/g","en":"142 mAh/g"}},{"label":{"ar":"الفقد بعد 20 دورة","en":"Loss after 20 cycles"},"value":{"ar":"4%","en":"4%"}}]'],
  ["rep-3", "job-1", "مسودة تقرير FTIR لشرائح PVC", "FTIR draft report for PVC sheets", 1, "2026-12-26", "draft", "مسودة أولى: لا توجد إضافات ممنوعة في العينات 1–6، والعينة 7 تحتاج إعادة قياس.", "First draft: no banned additives in samples 1–6; sample 7 needs a re-run.", '[{"name":"FTIR-draft.pdf","kind":"pdf"}]', '[]']
];

const invoices = [
  ["inv-1", "job-1", "INV-2026-0114", "2026-12-16", "2026-12-30", "paid", '[{"label":{"ar":"استلام العينات وتشغيل FTIR","en":"Sample intake and FTIR run"},"amount":4400}]', "2026-12-18"],
  ["inv-2", "job-2", "INV-2026-0108", "2026-12-19", "2027-01-02", "paid", '[{"label":{"ar":"هضم العينات","en":"Sample digestion"},"amount":26400}]', "2026-12-21"],
  ["inv-3", "job-3", "INV-2026-0101", "2026-11-21", "2026-12-05", "paid", '[{"label":{"ar":"تشغيل XRD","en":"XRD run"},"amount":4800}]', "2026-11-25"],
  ["inv-4", "job-3", "INV-2026-0109", "2026-12-06", "2026-12-20", "paid", '[{"label":{"ar":"تقرير حجم الحبيبات","en":"Crystallite size report"},"amount":2400}]', "2026-12-10"],
  ["inv-5", "job-5", "INV-2026-0112", "2026-12-21", "2027-01-04", "due", '[{"label":{"ar":"قياسات CV","en":"CV measurements"},"amount":4000}]', null],
  ["inv-6", "job-6", "INV-2026-0115", "2026-12-24", "2027-01-07", "due", '[{"label":{"ar":"تشغيل العينات الأربع","en":"Running the four samples"},"amount":3600}]', null]
];

const tickets = [
  ["tk-1", "الفاتورة مش ظاهرة في حساب المعمل", "Invoice not showing in the lab account", "billing", "high", "open", "usr-10", "دعم معمل", "Mamal support", "job-1", "2026-12-24", "2026-12-26"],
  ["tk-2", "طلب تعديل موعد التسليم", "Request to change the delivery date", "job", "normal", "open", "usr-4", "دعم معمل", "Mamal support", "job-2", "2026-12-22", "2026-12-25"],
  ["tk-3", "مشكلة في فتح ملف التقرير", "Cannot open the report file", "technical", "high", "waiting", "usr-1", "الفريق التقني", "Engineering", "job-3", "2026-12-19", "2026-12-23"],
  ["tk-4", "استفسار عن ضريبة القيمة المضافة", "Question about VAT on lab services", "billing", "low", "closed", "usr-6", "دعم معمل", "Mamal support", "job-1", "2026-12-10", "2026-12-14"],
  ["tk-5", "طلب إعادة قياس عينة", "Request to re-run one sample", "job", "normal", "open", "usr-5", "دعم معمل", "Mamal support", "job-5", "2026-12-26", "2026-12-27"]
];

const ticketMessages = [
  ["tmsg-1", "tk-1", "usr-10", "أرسلنا الفاتورة INV-2026-0114 ودفعها العميل، لكنها مش ظاهرة في كشف حساب المعمل.", "Invoice INV-2026-0114 was paid by the client but does not appear in the lab statement.", "2026-12-24"],
  ["tmsg-2", "tk-1", "usr-9", "شكرًا، بنراجع تسوية الدفعة ونرد خلال 24 ساعة.", "Thanks, we are checking the payment reconciliation and will reply within 24 hours.", "2026-12-26"],
  ["tmsg-3", "tk-2", "usr-4", "أحتاج تأجيل التسليم أسبوع لأن عينتين وصلتا متأخرتين.", "I need a one-week extension because two samples arrived late.", "2026-12-22"],
  ["tmsg-4", "tk-2", "usr-9", "تم إبلاغ المعمل، والتعديل محتاج موافقة الطرفين.", "The lab has been notified; the change needs both sides to agree.", "2026-12-25"],
  ["tmsg-5", "tk-3", "usr-1", "لما بفتح ملف التقرير بيظهر خطأ في التحميل.", "Opening the report file shows a download error.", "2026-12-19"],
  ["tmsg-6", "tk-3", "usr-9", "الملف اتصلح، جرّبي تاني وقوليلنا.", "The file has been fixed, please try again.", "2026-12-23"],
  ["tmsg-7", "tk-4", "usr-6", "هل السعر شامل ضريبة 14%؟", "Does the price include 14% VAT?", "2026-12-10"],
  ["tmsg-8", "tk-4", "usr-9", "السعر قبل الضريبة، والضريبة بتتضاف على الفاتورة.", "Prices exclude VAT; it is added on the invoice.", "2026-12-14"],
  ["tmsg-9", "tk-5", "usr-5", "العينة رقم 7 في مسودة التقرير محتاجة إعادة قياس.", "Sample 7 in the draft report needs a re-run.", "2026-12-26"]
];

const activity = [
  ["act-1", "job-1", null, "milestone", "تمت الموافقة على مرحلة استلام العينات وتشغيل FTIR", "Milestone approved: sample intake and FTIR run", "2026-12-16"],
  ["act-2", "job-1", null, "invoice", "فاتورة INV-2026-0114 اتدفعت", "Invoice INV-2026-0114 paid", "2026-12-18"],
  ["act-3", "job-1", null, "log", "المعمل سجل 3 ساعات على مسودة التقرير", "Lab logged 3 hours on the draft report", "2026-12-26"],
  ["act-4", "job-2", null, "milestone", "تمت الموافقة على مرحلة هضم العينات", "Milestone approved: sample digestion", "2026-12-19"],
  ["act-5", "job-2", null, "invoice", "فاتورة INV-2026-0108 اتدفعت", "Invoice INV-2026-0108 paid", "2026-12-21"],
  ["act-6", "job-3", null, "report", "تقرير XRD اتسلم للعميل", "XRD report delivered to the client", "2026-12-04"],
  ["act-7", "job-4", null, "log", "المعمل سجل 5 ساعات على تصوير SEM", "Lab logged 5 hours on SEM imaging", "2026-12-15"],
  ["act-8", "job-5", null, "report", "تقرير CV اتسلم للعميل", "CV report delivered to the client", "2026-12-24"],
  ["act-9", "job-6", null, "milestone", "تمت الموافقة على مرحلة تشغيل العينات", "Milestone approved: running the samples", "2026-12-24"],
  ["act-10", "job-6", null, "log", "المعمل سلّم تقرير الحيود للمراجعة", "The lab submitted the diffraction report for review", "2026-12-27"]
];

const settings = {
  commission: 12,
  vat: 14,
  specialties: ["materials", "chemistry", "pharma", "energy", "biology"],
  payoutCycle: { ar: "كل أسبوعين، يوم الخميس", en: "Fortnightly, on Thursday" },
  currency: "EGP",
  autoApproveDays: 7
};

export function seedIfEmpty() {
  const n = one("SELECT COUNT(*) AS n FROM users").n;
  if (n > 0) return false;
  const hash = hashPassword(PW);
  tx(() => {
    for (const u of users) {
      run(
        `INSERT INTO users (id,name_ar,name_en,email,pass_hash,role,org_ar,org_en,city_ar,city_en,phone,status,joined,rating,reviews,about_ar,about_en,specialties,verified,logo)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        u[0], u[1], u[2], u[3], hash, u[4], u[5], u[6], u[7], u[8], u[9], u[10], u[11], u[12], u[13], u[14], u[15], u[16], u[17], u[18]
      );
    }
    for (const t of tests)
      run(`INSERT INTO tests VALUES (?,?,?,?,?,?,?,?,?,?,?)`, ...t);
    for (const r of requests)
      run(`INSERT INTO requests VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`, ...r);
    for (const b of bids)
      run(`INSERT INTO bids VALUES (?,?,?,?,?,?,?,?,?,?)`, ...b);
    for (const j of jobs)
      run(`INSERT INTO jobs VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`, ...j);
    for (const m of milestones)
      run(`INSERT INTO milestones VALUES (?,?,?,?,?,?,?,?,?,?,?)`, ...m);
    for (const l of logs)
      run(`INSERT INTO work_logs (id,job_id,date,task_ar,task_en,hours,billable,status,approved_at) VALUES (?,?,?,?,?,?,?,?,?)`, ...l);
    for (const r of reports)
      run(`INSERT INTO reports VALUES (?,?,?,?,?,?,?,?,?,?,?)`, ...r);
    for (const i of invoices)
      run(`INSERT INTO invoices VALUES (?,?,?,?,?,?,?,?)`, ...i);
    for (const t of tickets)
      run(`INSERT INTO tickets VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`, ...t);
    for (const m of ticketMessages)
      run(`INSERT INTO ticket_messages VALUES (?,?,?,?,?,?)`, ...m);
    for (const a of activity)
      run(`INSERT INTO activity VALUES (?,?,?,?,?,?,?)`, ...a);
    for (const [k, v] of Object.entries(settings))
      run(`INSERT INTO settings (key, value) VALUES (?, ?)`, k, JSON.stringify(v));
  });
  return true;
}
