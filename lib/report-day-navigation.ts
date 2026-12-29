export type ReportDayIndexItem=number|'gap';
/** Bounded visible index; dates and report state remain owned by the form. */
export function reportDayIndex(total:number,current:number,compact=false):ReportDayIndexItem[]{
 if(!Number.isSafeInteger(total)||total<=0||!Number.isSafeInteger(current)||current<0||current>=total)return [];
 if(total<=(compact?5:7))return Array.from({length:total},(_,i)=>i);
 const selected=new Set([0,current,total-1]);
 if(!compact){if(current>0)selected.add(current-1);if(current<total-1)selected.add(current+1);}
 const sorted=[...selected].sort((a,b)=>a-b),result:ReportDayIndexItem[]=[];
 sorted.forEach((value,i)=>{const previous=sorted[i-1];if(i&&value-previous===2)result.push(previous+1);else if(i&&value-previous>2)result.push('gap');result.push(value);});
 return result;
}
