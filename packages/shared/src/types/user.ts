export type Language = 'te' | 'hi' | 'ta' | 'en';

export type Gender = 'male' | 'female' | 'other';

export interface User {
  _id: string;
  phone: string;
  name: string;
  age: number;
  gender: Gender;
  language: Language;
  district: string;
  state: string;
  abha_id: string | null;
  asha_worker_phone: string | null;
  emergency_contact_phone: string | null;
  created_at: string;
  last_screening_at: string | null;
  consent_given_at: string;
}

export interface UserProfile {
  name: string;
  age: number;
  gender: Gender;
  language: Language;
  district: string;
  state: string;
}

export interface UpdateAshaWorkerDto {
  asha_worker_phone: string;
}

export interface UpdateEmergencyContactDto {
  emergency_contact_phone: string;
}
