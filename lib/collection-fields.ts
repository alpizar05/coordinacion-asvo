export const commonOutingFields = [
  { name: 'title', label: 'Título', multiline: false, required: true },
  { name: 'location', label: 'Estación o lugar', multiline: false, required: true },
  { name: 'unit', label: 'Unidad responsable', multiline: false, required: true },
  { name: 'category', label: 'Categoría', multiline: false, required: false },
  { name: 'requirements', label: 'Requisitos', multiline: true, required: false },
  { name: 'logistics', label: 'Logística', multiline: true, required: false },
  { name: 'transport_details', label: 'Transporte', multiline: true, required: false },
  { name: 'food_details', label: 'Alimentación', multiline: true, required: false },
  { name: 'lodging_details', label: 'Hospedaje', multiline: true, required: false },
] as const;

export const supportRequestFields = [
  { name: 'organization', label: 'Organización solicitante', multiline: false },
  { name: 'contact', label: 'Contacto solicitante', multiline: false },
  { name: 'area', label: 'Área silvestre protegida', multiline: false },
  { name: 'activity', label: 'Tipo de actividad', multiline: false },
  { name: 'plan', label: 'Plan de trabajo', multiline: true },
] as const;

/** Earlier transport/food/lodging were block-owned. Absence of a common key preserves that contract. */
export function hasCommonField(defaults:Record<string,unknown>,name:string){return !['category','transport_details','food_details','lodging_details'].includes(name)||Object.hasOwn(defaults,name);}
