/** Activity category is independent of unit, status and evidence of attendance. */
export const activityCategories=['voluntariado','curso'] as const;
export type ActivityCategory=typeof activityCategories[number];
export function isActivityCategory(value:unknown):value is ActivityCategory{return activityCategories.some(v=>v===value);}
export function activityCategoryLabel(value:unknown){return value==='curso'?'Curso':value==='voluntariado'?'Voluntariado':'Sin categoría documentada';}
export function activityCategoryError(value:unknown){return value===null||value===undefined||value===''||isActivityCategory(value)?null:'Elegí Curso, Voluntariado o Sin documentar.';}
