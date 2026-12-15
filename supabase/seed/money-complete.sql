-- MASTERMIND — الذكاء المالي: الوحدة + الاختبار النهائي. Staged, NOT applied.
-- unit 263d9c70-d347-43bc-9e4a-9513a5a5eac6 · course c55a716d-8bff-40c7-9cdf-291089d0135e
begin;

insert into public.course_questions (unit_id, idx, prompt, answer_text)
select '263d9c70-d347-43bc-9e4a-9513a5a5eac6', 1, 'شنو الفرق بين «المال كفكرة» و«المال كنظام»؟', 'الفكرة هي التصور اللي كتقول ليك منين كيجي المال وعلاش؛ النظام هو القواعد اليومية اللي كتخلي المال يبقى ويتراكم: دخل معروف، مصروف مكتوب، ادخار أوتوماتيكي، وقرار قبل الشراء. الفكرة بلا نظام كتبقى نية، والنظام بلا فكرة كيتوقف أول مرة يتبدل فيها الدخل.'
where not exists (select 1 from public.course_questions where unit_id='263d9c70-d347-43bc-9e4a-9513a5a5eac6' and idx=1);
insert into public.course_questions (unit_id, idx, prompt, answer_text)
select '263d9c70-d347-43bc-9e4a-9513a5a5eac6', 2, 'علاش الميزانية كتسمى «خريطة» ماشي «حساب»؟', 'حيت كتتكتب قبل الشهر وكتوري فين غادي يمشي كل درهم قبل ما يمشي. الحساب كيجي من بعد وكيقول ليك فين طاح الدرهم. اللي كيخدم بالميزانية كيقرر قبل، واللي كيحاسب غير كيندم من بعد.'
where not exists (select 1 from public.course_questions where unit_id='263d9c70-d347-43bc-9e4a-9513a5a5eac6' and idx=2);
insert into public.course_questions (unit_id, idx, prompt, answer_text)
select '263d9c70-d347-43bc-9e4a-9513a5a5eac6', 3, '«ادفع لنفسك أولاً» — شنو كتعني بالضبط، وشنو الفرق بينها وبين «إلا بقى شي حاجة»؟', 'كتعني أن الادخار كيتحول أوتوماتيكياً نهار الدخل قبل أي مصروف، ماشي من الباقي. «إلا بقى شي حاجة» كتخلي الادخار رهينة للمصروف، وفي الغالب ما كيبقى والو. الفرق ماشي فالمبلغ، الفرق فالترتيب.'
where not exists (select 1 from public.course_questions where unit_id='263d9c70-d347-43bc-9e4a-9513a5a5eac6' and idx=3);
insert into public.course_questions (unit_id, idx, prompt, answer_text)
select '263d9c70-d347-43bc-9e4a-9513a5a5eac6', 4, 'صندوق الطوارئ: شحال خاصو يكون، فين كتحطو، وعلاش ماشي هو الاستثمار؟', 'من ثلاثة لستة أشهر من المصاريف الضرورية، فحساب منفصل وسهل الوصول. ماشي استثمار حيت الاستثمار ممكن يطيح فالوقت اللي كتحتاجو فيه؛ الطوارئ خاصها تكون متوفرة وساكنة، والاستثمار خاصو وقت.'
where not exists (select 1 from public.course_questions where unit_id='263d9c70-d347-43bc-9e4a-9513a5a5eac6' and idx=4);
insert into public.course_questions (unit_id, idx, prompt, answer_text)
select '263d9c70-d347-43bc-9e4a-9513a5a5eac6', 5, 'فالديون، علاش «الحقيقة قبل الخطة»؟ شنو كتعني الحقيقة؟', 'حيت الخطة اللي كتبنى على أرقام ناقصة كتطيح من أول شهر. الحقيقة هي اللائحة الكاملة: شكون كتخلص، شحال، بأي فايدة، وأشمن تاريخ، بلا ما تخبي حتى دين على راسك ولا على راس دارك.'
where not exists (select 1 from public.course_questions where unit_id='263d9c70-d347-43bc-9e4a-9513a5a5eac6' and idx=5);
insert into public.course_questions (unit_id, idx, prompt, answer_text)
select '263d9c70-d347-43bc-9e4a-9513a5a5eac6', 6, 'المشروع الجانبي: علاش «ابدأ صغيراً، واختبر قبل أن تستثمر»؟ عطي مثال ديال اختبار رخيص.', 'حيت السوق هو اللي كيجاوب، ماشي الحماس. مثال: عشرة كبار ديال الخدمة على صفحة وحدة، ولا إعلان صغير ب200 درهم، ولا بيع لثلاثة زبناء قبل ما تشري السلعة. إلا ما جاوبش السوق، خسرتي شوية؛ إلا جابك، عندك دليل قبل ما تحط الفلوس الكبيرة.'
where not exists (select 1 from public.course_questions where unit_id='263d9c70-d347-43bc-9e4a-9513a5a5eac6' and idx=6);
insert into public.course_final_questions (course_id, idx, prompt, answer_text, must_pass)
select 'c55a716d-8bff-40c7-9cdf-291089d0135e', 1, 'عرّف الوعي المالي بجملة واحدة، وعطي جوج علامات على أنك ولّيت واعي فالمال.', 'الوعي المالي هو أنك تعرف منين كيدخل المال، فين كيخرج، وعلاش كتاخد كل قرار. علامتين: كتعرف رقم مصروفك الشهري بلا ما تحسب، وعندك مبلغ مدخر كيتزاد كل شهر بلا ما تفكر فيه.', false
where not exists (select 1 from public.course_final_questions where course_id='c55a716d-8bff-40c7-9cdf-291089d0135e' and idx=1);
insert into public.course_final_questions (course_id, idx, prompt, answer_text, must_pass)
select 'c55a716d-8bff-40c7-9cdf-291089d0135e', 2, 'الميزانية: كيف كتوزع دخل شهري، وعلاش الأرقام كتتكتب قبل الشهر ماشي من بعدو؟', 'كتقسم الدخل على أبواب ثابتة (ضروري، دين، ادخار، مرن) وكتعطي لكل باب رقم قبل ما يبدا الشهر. قبل الشهر حيت القرار كيتاخد بالعقل، ومن بعد الشهر كيتاخد بالضغط.', false
where not exists (select 1 from public.course_final_questions where course_id='c55a716d-8bff-40c7-9cdf-291089d0135e' and idx=2);
insert into public.course_final_questions (course_id, idx, prompt, answer_text, must_pass)
select 'c55a716d-8bff-40c7-9cdf-291089d0135e', 3, 'شنو الفرق بين الحاجة والرغبة، وكيف كتستعمل هاد الفرق فقرار شراء؟', 'الحاجة كتحل مشكل حاضر (ماكلة، كراء، دوا)، والرغبة كتبغي شي حاجة ماشي ضرورية دابا. كتستعمل الفرق بسؤالين: شنو كيوقع إلا ما شريتهاش هاد الشهر؟ وواش كنقدر نستنى 48 ساعة؟', false
where not exists (select 1 from public.course_final_questions where course_id='c55a716d-8bff-40c7-9cdf-291089d0135e' and idx=3);
insert into public.course_final_questions (course_id, idx, prompt, answer_text, must_pass)
select 'c55a716d-8bff-40c7-9cdf-291089d0135e', 4, 'الادخار: عطي قاعدة ديال النسبة، وشنو كتدير بيها إلا كان الدخل ما كيكفيش.', 'قاعدة 10٪ على الأقل من كل دخل، وكترة كل مرة يزيد الدخل. إلا ما كيكفيش، ما كتنقصش الادخار لصفر: كتصغر النسبة (5٪) وكتحيد المصاريف المرنة واحد بواحد حتى ترجع للتوازن.', false
where not exists (select 1 from public.course_final_questions where course_id='c55a716d-8bff-40c7-9cdf-291089d0135e' and idx=4);
insert into public.course_final_questions (course_id, idx, prompt, answer_text, must_pass)
select 'c55a716d-8bff-40c7-9cdf-291089d0135e', 5, 'صندوق الطوارئ: شحال من شهر، فين كتحطو، وشنو ما خاصكش تدير بيه.', 'من 3 ل6 أشهر من الضروري، فحساب منفصل. ما كتحطوش فشي حاجة كتطيح ولا كتحبس الفلوس، وما كتستعملوش للعرض ولا للسفر: غير للطوارئ الحقيقية (صحة، فقدان دخل، إصلاح ضروري).', false
where not exists (select 1 from public.course_final_questions where course_id='c55a716d-8bff-40c7-9cdf-291089d0135e' and idx=5);
insert into public.course_final_questions (course_id, idx, prompt, answer_text, must_pass)
select 'c55a716d-8bff-40c7-9cdf-291089d0135e', 6, 'الديون: بأي ترتيب كتسدّدها، وعلاش هاد الترتيب؟', 'أولاً الدين اللي فيه فايدة عالية والتأخير فيه كيغلاّ (بطاقة، سلفة)، من بعد الدين اللي كيهدد العلاقة ولا فيه ضمان، ومن بعد الباقي. الترتيب كيتبع الثمن والضرر، ماشي الراحة النفسية.', false
where not exists (select 1 from public.course_final_questions where course_id='c55a716d-8bff-40c7-9cdf-291089d0135e' and idx=6);
insert into public.course_final_questions (course_id, idx, prompt, answer_text, must_pass)
select 'c55a716d-8bff-40c7-9cdf-291089d0135e', 7, '«الحقيقة قبل الخطة» فالديون: عطي جوج خطوات عملية كتبدا بها اليوم.', 'الأولى: لائحة كاملة لكل دين (شكون، شحال، فايدة، تاريخ). الثانية: حساب المبلغ اللي كتقدر تخلصو كل شهر بصدق، من بعد توزيعو على الديون بالترتيب. بلا اللائحة كل خطة كتطيح.', false
where not exists (select 1 from public.course_final_questions where course_id='c55a716d-8bff-40c7-9cdf-291089d0135e' and idx=7);
insert into public.course_final_questions (course_id, idx, prompt, answer_text, must_pass)
select 'c55a716d-8bff-40c7-9cdf-291089d0135e', 8, 'المشروع الجانبي: كيف كتختبر فكرة بأقل من 500 درهم؟', 'كتعرض الخدمة ولا المنتج على عدد صغير من الناس قبل ما تصنعو: صفحة وحدة، 20 رسالة، ولا وقفة فالسوق. كتشوف واش كاين طلب حقيقي وواش كيخلصو. إلا ما خلصش حتى واحد، الفكرة ما زال ما جاهزة، وخسارتك كانت صغيرة.', false
where not exists (select 1 from public.course_final_questions where course_id='c55a716d-8bff-40c7-9cdf-291089d0135e' and idx=8);
insert into public.course_final_questions (course_id, idx, prompt, answer_text, must_pass)
select 'c55a716d-8bff-40c7-9cdf-291089d0135e', 9, 'الإرث: شنو الفرق بين اللي كتتركه واللي كتنقله؟', 'اللي كتتركه هو المال والحوايج. اللي كتنقله هو المعرفة، والسلوك، والقواعد اللي كتخلي الجيل اللي من بعدك ما يعاودش نفس الغلط. الأول كيتقسم، والثاني كيتوارث.', false
where not exists (select 1 from public.course_final_questions where course_id='c55a716d-8bff-40c7-9cdf-291089d0135e' and idx=9);
insert into public.course_final_questions (course_id, idx, prompt, answer_text, must_pass)
select 'c55a716d-8bff-40c7-9cdf-291089d0135e', 10, 'لغة المال: اشرح «الفايدة المركبة» و«التدفق النقدي» بمثال من حياتك.', 'الفايدة المركبة: فلوس كتربح فايدة على الفايدة، بحال 1000 درهم كتربح 5٪ كل عام وكتخلي الربح معاهم. التدفق النقدي: اللي كيدخل ناقص اللي كيخرج فالشهر؛ إيجار كيدخل 2000 ومصاريف 1500، التدفق 500.', false
where not exists (select 1 from public.course_final_questions where course_id='c55a716d-8bff-40c7-9cdf-291089d0135e' and idx=10);
insert into public.course_final_questions (course_id, idx, prompt, answer_text, must_pass)
select 'c55a716d-8bff-40c7-9cdf-291089d0135e', 11, 'ورشة التسعين يوماً: عطي ثلاثة أهداف مالية ل90 يوم، وكيف كتقيس كل واحد.', 'مثال: صندوق طوارئ 3000 درهم (كتقيس بالمبلغ فالحساب)، تسديد دين 2000 (كتقيس بالرصيد المتبقي)، مصروف مكتوب 3 أشهر (كتقيس بعدد الأشهر اللي كتبتي فيهم كل درهم). الهدف بلا رقم وبلا تاريخ ماشي هدف.', false
where not exists (select 1 from public.course_final_questions where course_id='c55a716d-8bff-40c7-9cdf-291089d0135e' and idx=11);
insert into public.course_final_questions (course_id, idx, prompt, answer_text, must_pass)
select 'c55a716d-8bff-40c7-9cdf-291089d0135e', 12, 'إلا جاك دخل زايد غير متوقع، شنو كدير بيه بالترتيب؟ وعلاش؟', 'الأول للدين الغالي، الثاني لصندوق الطوارئ حتى يكمل، الثالث للاستثمار ولا للمشروع، والرابع شي حاجة كتفرح بلا ما تضر. هاد الترتيب حيت الأول كيحيد الخطر، واللخر كيخليك تكمل بلا ندم.', false
where not exists (select 1 from public.course_final_questions where course_id='c55a716d-8bff-40c7-9cdf-291089d0135e' and idx=12);

-- the unit recording (audio only, one per unit). The row goes in once the file is
-- in the bucket at money/unit-01.mp3 (uploaded: 1,601,754 B, mp3 mono 44.1 kHz 128 kbps, 100.04 s).
insert into public.course_media (course_id, unit_id, lesson_id, kind, storage_path, duration_seconds, is_published)
select 'c55a716d-8bff-40c7-9cdf-291089d0135e', '263d9c70-d347-43bc-9e4a-9513a5a5eac6', null, 'audio', 'money/unit-01.mp3', 100, true
where not exists (
  select 1 from public.course_media
  where unit_id = '263d9c70-d347-43bc-9e4a-9513a5a5eac6' and lesson_id is null and kind = 'audio'
);

-- price: matches the store (formations-017 = 2000 MAD, price_from). Nothing else touched.
update public.courses set price = 2000, price_after = 2000 where slug = 'money';

-- checks
select (select count(*) from public.course_questions where unit_id='263d9c70-d347-43bc-9e4a-9513a5a5eac6') as unit_questions,
       (select count(*) from public.course_final_questions where course_id='c55a716d-8bff-40c7-9cdf-291089d0135e') as final_questions,
       (select price from public.courses where slug='money') as price;
commit;
