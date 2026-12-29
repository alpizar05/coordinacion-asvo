import type {ParticipationRow,DailyParticipation} from './participation-rules';

/** Read-only projection: no inference from registration intervals, historical totals or report counts. */
export function dailyParticipationMetrics(rows:ParticipationRow[]){
 const days=new Map<string,{row:ParticipationRow;day:DailyParticipation}>(),withoutDaily=new Set<string>();
 for(const row of rows){
  if(!row.daily?.length)withoutDaily.add(row.outing_id);
  for(const day of row.daily||[])days.set(`${row.outing_id}/${day.date}`,{row,day});
 }
 let daysPerson=0,hours=0,pendingParticipationDays=0,pendingHoursDays=0,unclassifiedDays=0;
 const calendar=new Set<string>(),overlapDates=new Set<string>();
 for(const{row,day}of days.values()){
  if(row.category!=='voluntariado'){if(!row.category)unclassifiedDays++;continue;}
  const positive=day.participation==='participo';
  const globalConfirmed=row.attended&&!row.absent;
  if(positive&&globalConfirmed){daysPerson++;calendar.add(day.date);}
  if(day.participation==='conflicto'||day.participation==='pendiente'||(positive&&!globalConfirmed))pendingParticipationDays++;
  if(positive){
   if(day.overlapping)overlapDates.add(day.date);
   if(globalConfirmed&&!day.overlapping&&day.validatedHours!==null&&Number.isInteger(day.validatedHours)&&day.validatedHours>=0&&day.validatedHours<=24)hours+=day.validatedHours;
   else pendingHoursDays++;
  }
 }
 return {daysPerson,calendarDays:calendar.size,hours,pendingParticipationDays,pendingHoursDays,overlapDates:overlapDates.size,unclassifiedDays,withoutDailyOutings:withoutDaily.size};
}
