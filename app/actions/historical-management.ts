'use server';
import {revalidatePath} from 'next/cache';
import {staff} from '../../lib/auth';
import {sql} from '../../lib/db';
import {manageHistorical,type HistoryManagementResult} from '../../lib/historical-management';
export async function saveHistoricalManagement(form:FormData):Promise<HistoryManagementResult>{
 const user=await staff();if(!user)return {error:'Iniciá sesión para gestionar el registro.'};
 const result=await manageHistorical(sql,user,form);
 if(result.saved===true){try{revalidatePath('/coordinacion','layout');}catch{console.warn('Gestión histórica confirmada; refresco pendiente.');}}
 return result;
}
