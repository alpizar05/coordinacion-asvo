import {staff} from '../../../../../lib/auth';
import {sql} from '../../../../../lib/db';
import {readPlacePhotoBytes} from '../../../../../lib/place-photo-sources';
import type {PlacePhotoContext} from '../../../../../lib/place-photo-types';
import {uuid} from '../../../../../lib/form-input';
export async function GET(request:Request,{params}:{params:Promise<{id:string}>}){
 const{id}=await params,q=new URL(request.url).searchParams,kind=q.get('kind'),resource=q.get('resource')||'',anchor=q.get('anchor')||'';const no=()=>new Response(null,{status:404,headers:{'Cache-Control':'no-store'}});if(!uuid(id)||!uuid(anchor))return no();let context:PlacePhotoContext;
 if(kind==='create')context={kind,unit:q.get('unit')||''};else if(['outing','request','catalogue'].includes(kind||'')&&uuid(resource)){if(kind==='outing')context={kind,id:resource};else if(kind==='request')context={kind,id:resource};else context={kind:'catalogue',id:resource};}else return no();
 const bytes=await readPlacePhotoBytes(sql,await staff(),context,anchor,id,q.get('v')==='tarjeta');return bytes?new Response(bytes,{headers:{'Content-Type':'image/webp','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}}):no();
}
