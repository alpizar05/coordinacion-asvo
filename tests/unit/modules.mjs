// Explicit denominator. Constants, React, SQL adapters and external contracts are not measured here.
export const coverageModules = [
 'meeting-decision-input.ts','meeting-validation.ts','meeting-presentation.ts',
 'staff-registration-result.ts','legacy-operation-result.ts','photo-result.ts','report-result.ts','runtime-config.mjs','security-rules.mjs','security-headers.mjs','mail-attempt-rules.mjs','workflow-transitions.ts','authorization.ts','form-input.ts','photo-metadata.ts','registry-csv.ts','graph-response.mjs','form-dates.mjs','form-result.ts','profile-validation.ts','filter-validation.ts',
 'registration-validation.ts','staff-registration-validation.ts','registry-validation.ts','outing-decision-validation.ts',
 'outing-form-validation.ts','report-daily-rows.ts','report-day-navigation.ts','report-day-work.ts','outing-report-daily-validation.ts','outing-report-validation.ts','outing-report-options.ts','registration-rules.ts',
 'daily-participation-metrics.ts','participation-rules.ts','volunteer-search-criteria.ts','registration-logistics.ts','registration-changes.ts',
 'participation-dates.ts','outing-logistics.ts','historical-import-plan.mjs','registration-mail-template.mjs','mail-cron.ts',
 'migration-sql.mjs','local-demo.mjs','place-photo-types.ts','place-information.ts','place-association.ts','place-presentation.ts','place-validation.ts','place-hierarchy.ts','historical-review/csv.mjs','historical-review/plan.mjs','historical-review/archive-review.mjs','historical-review/place-review.mjs','historical-review/extended-contract.mjs','historical-review/destination-comparison.mjs','historical-review/reconciled-places.mjs','historical-review/original-place-evidence.mjs','historical-review/all-history.mjs','historical-review/reserve-projection.mjs',
 'historical-reading.ts','navigation-context.ts','navigation-store.ts',
].map(name=>'lib/'+name);
