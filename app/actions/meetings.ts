'use server';
import {revalidatePath} from 'next/cache';
import {staff} from '../../lib/auth';
import {sql} from '../../lib/db';
import {manageMeeting as manage} from '../../lib/meeting-decisions';
import {saveMeetingEditor as saveEditor} from '../../lib/meeting-editor';
import {findMeetingVolunteers} from '../../lib/meeting-queries';
import {selectPlaces} from '../../lib/place-queries';
import type {MeetingPlaceSelectionContext} from '../../lib/place-types';
import type {MeetingDecision,MeetingResult} from '../../lib/meeting-types';
export async function saveMeetingEditor(id:string|null,form:FormData):Promise<MeetingResult>{const user=await staff();const result=await saveEditor(sql,user,id,form);if(result.saved===true){revalidatePath('/coordinacion/reuniones');revalidatePath(`/coordinacion/reuniones/${result.id}`);}return result;}
export async function searchMeetingPeople(context:{kind:'create';unit:string}|{kind:'meeting';id:string},query:string,page=1){return findMeetingVolunteers(sql,await staff(),context,query,page);}
export async function searchMeetingPlaces(context:MeetingPlaceSelectionContext,query:string,page=1){return selectPlaces(sql,await staff(),context,query,page);}

export async function manageMeeting(id:string,operation:MeetingDecision,form:FormData):Promise<MeetingResult>{const result=await manage(sql,await staff(),id,operation,form);if(result.saved===true){revalidatePath('/coordinacion/reuniones');revalidatePath(`/coordinacion/reuniones/${result.id}`);}return result;}
