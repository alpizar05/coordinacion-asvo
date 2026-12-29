-- New/edited declarations require at least 1 hour when a duration is supplied.
-- NOT VALID preserves existing historical zero-hour evidence unchanged.
-- Unknown duration in drafts remains allowed; finalization already requires hours.
alter table outing_report_daily_declarations add constraint daily_report_minimum_hour
  check (hours is null or hours>=1) not valid;
