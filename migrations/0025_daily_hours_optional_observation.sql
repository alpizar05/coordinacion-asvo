-- The compact report no longer collects an individual observation above 12 h.
-- Keep existing observations as evidence; no data updates or backfill.
alter table outing_report_daily_declarations
  drop constraint outing_report_daily_declarations_check;
