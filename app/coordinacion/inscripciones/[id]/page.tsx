import {staff} from '../../../../lib/auth';
import {HistoricalRecordView} from '../../historical-record-view';
export const metadata={title:'Inscripción histórica | ASVO'};
export default async function Page({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const {id}=await params;return <HistoricalRecordView user={await staff()} id={id} entity="inscripciones" query={await searchParams}/>;
}
