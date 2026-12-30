'use client';
import {RowActionPanel} from '../row-action-panel';
import type {MeetingStatus} from '../../../lib/meeting-types';
import {ContextDetailLink} from '../navigation-context';
export function MeetingRowMenu({id,title,status}:{id:string;title:string;status:MeetingStatus}){return <RowActionPanel title={title} triggerLabel={`Gestionar ${title}`}>{()=> <div className="registration-action-menu meeting-row-menu"><ContextDetailLink href={`/coordinacion/reuniones/${id}`} anchor={`reunion-${id}`}>Ver reunión</ContextDetailLink>{<ContextDetailLink href={`/coordinacion/reuniones/${id}?editar=1`} anchor={`reunion-${id}`}>{status==='programada'?'Editar reunión':'Corregir reunión'}</ContextDetailLink>}</div>}</RowActionPanel>;}
