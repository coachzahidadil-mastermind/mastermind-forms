-- 2026-12-10 · a course certificate waits for the whole course to exist
alter table courses add column if not exists units_expected int not null default 8;
comment on column courses.units_expected is 'units the course is made of; the certificate needs this many units, all passed';
