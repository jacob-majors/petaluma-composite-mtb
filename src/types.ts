export type UserRole = 'admin' | 'coach' | 'parent' | 'athlete';

export interface User {
  id: number;
  name: string;
  role: UserRole;
  email: string;
  category?: string;
  grade?: string;
  parentId?: number;
  isAdmin?: boolean;
}

export interface RSVP {
  id: number;
  eventId: number;
  userId: number;
  status: 'yes' | 'no' | 'maybe';
  user_name?: string;
}

export interface Activity {
  id: number;
  type: 'event' | 'form' | 'chat' | 'media' | 'roster';
  user_name: string;
  details: string;
  timestamp: string;
}

export interface Event {
  id: number;
  title: string;
  description: string;
  start_date: string;
  end_date?: string;
  type: string;
  location: string;
}

export interface ChatRoom {
  id: number;
  name: string;
}

export interface Form {
  id: number;
  title: string;
  description: string;
  file_name: string;
  uploaded_at: string;
}

export interface Album {
  id: number;
  name: string;
  description: string;
  created_at: string;
}

export interface MediaItem {
  id: number;
  album_id: number;
  user_id: number;
  user_name: string;
  url: string;
  type: 'image' | 'video';
  uploaded_at: string;
}

export interface ChatMessage {
  id?: number;
  roomId: number;
  userId: number;
  user_name: string;
  message: string;
  timestamp: string;
}

export interface RideGroup {
  id: number;
  name: string;
  description: string;
  created_at: string;
  member_ids: number[];
}
