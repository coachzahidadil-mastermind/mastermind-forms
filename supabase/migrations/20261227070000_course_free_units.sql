-- الباب المجاني: أول وحدة من كل تكوين كتتحل للزائر بلا كود وبلا تسجيل (قراءة فقط).
-- القاعدة: الزبون كيشوف القيمة قبل ما يخلص درهم. والباقي كيتفتح بالكود.

alter table courses add column if not exists free_units int not null default 0;

-- غير التكوين اللي مازال ما تفتحش (is_available=false) وعندو الوحدة 1 مكتوبة فعلاً.
-- تكوين قابل للبيع (money) ما كيتحلش: الوحدة 1 ديالو هي التكوين كامل، فالباب المجاني كيسرّب المنتج.
update courses c
   set free_units = 1
 where c.slug in ('network')
   and exists (
     select 1 from course_units u
      where u.course_id = c.id and u.is_active = true and u.idx = 1
   );

-- تحقّق قبل وبعد: شوف واش الوحدة 1 كاينة بالدروس ديالها
-- select c.slug, c.is_available, c.price, c.free_units,
--        (select count(*) from course_units u where u.course_id = c.id and u.is_active) as units,
--        (select count(*) from course_lessons l
--           join course_units u on u.id = l.unit_id
--          where u.course_id = c.id) as lessons
--   from courses c where c.slug in ('network');
