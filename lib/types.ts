export type HouseType='Bedsitter'|'1 Bedroom'|'2 Bedrooms'|'3 Bedrooms'|'4 Bedrooms'
export type VacancyStatus='Vacant now'|'Vacant in 5 days'|'Vacant in 10 days'|'Vacant in 15 days'|'Vacant in 30 days'
export type Listing={
  id:string;hood:string;area:string;houseType:HouseType;rent:number;deposit:number|null;vacancy:VacancyStatus;
  water:string;security:string;road:string;internet:string;parking:string;
  sittingRoom:string;bedroom:string;bedroom2?:string;bedroom3?:string;bedroom4?:string;kitchen:string;washroom:string;
  contactName:string;contactPhone?:string;
  caretakerName?:string;caretakerPhone?:string;
  isDemo?:boolean; // true for seed/placeholder listings, false/undefined for real posted ones
  ownerId?:string; // owning profile id, undefined for demo listings
  status?:string; // 'active' | 'deleted' | etc — only meaningful for real listings
}

// ---- Real database row shapes (mirrors supabase/schema.sql) ----
export type PropertyRow = {
  id:string; owner_id:string|null; hood:string; area:string; house_type:HouseType;
  rent:number; deposit:number|null; vacancy_date:string;
  water:string|null; security:string|null; road:string|null; internet:string|null; parking:string|null;
  caretaker_name:string|null; caretaker_phone:string|null;
  created_at:string; status:string;
}
export type PropertyMediaRow = {
  id:string; property_id:string; room_type:string|null; media_type:'photo'|'video';
  storage_path:string; captured_at:string|null; latitude:number|null; longitude:number|null;
  ai_verified:boolean; created_at:string;
}
export type ProfileRow = { id:string; full_name:string|null; phone:string|null; created_at:string }
export type FavoriteRow = { user_id:string; property_id:string; created_at:string }
export type MessageRow = {
  id:string; sender_id:string|null; receiver_id:string|null; property_id:string|null;
  body:string; created_at:string;
}
// A message thread as shown in the inbox: one row per (other person, property) pair.
export type Thread = {
  otherUserId:string; otherUserName:string;
  propertyId:string|null; propertyLabel:string;
  lastBody:string; lastAt:string; unread:boolean;
}

/** Card/row thumbnails used to show the Sitting Room (or Main Room) photo only.
 *  If that one slot is empty but the listing still has other room photos, show
 *  one of those instead of a blank box. Returns '' only if every slot is empty. */
export function firstAvailablePhoto(l: Listing): string {
  return l.sittingRoom || l.bedroom || l.bedroom2 || l.bedroom3 || l.bedroom4 || l.kitchen || l.washroom || ''
}
