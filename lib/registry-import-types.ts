export type ImportKind='volunteers'|'policies';
export type ImportContext={reviewCsv?:string;excludedCsv?:string};
export type ImportJson=string|number|boolean|null|ImportJson[]|{[key:string]:ImportJson};
export const importFieldLabels={name:'Nombre',surname:'Primer apellido',second_surname:'Segundo apellido',email:'Correo',whatsapp:'Teléfono principal',additional_phones:'Teléfonos adicionales',birth:'Fecha de nacimiento',policy_declaration:'Situación declarada de póliza',import_metadata:'Evidencia y procedencia',policies:'Pólizas pendientes'} as const;
export type ImportField=keyof typeof importFieldLabels;
export type ImportChange={field:ImportField;before:ImportJson;after:ImportJson;source:string;clear:boolean;checked:boolean};
export type ImportRow={key:string;line:number;id:string;name:string;surname:string;email:string;kind:string;number:string;valid:boolean;checked:boolean;state:string;issues:{column:string;reason:string}[];current?:{id:string;name:string;surname:string;email:string|null};version:string;values?:Partial<Record<ImportField,ImportJson>>;changes?:ImportChange[];review?:string[];excluded?:boolean;source?:string};
