export type ConsentScope = 'data_collection' | 'asha_notifications' | 'analytics';

export interface ConsentStatus {
  data_collection: boolean;
  asha_notifications: boolean;
  analytics: boolean;
}

export interface ConsentRecord {
  user_id: string;
  scope: ConsentScope;
  granted: boolean;
  granted_at: Date | null;
  revoked_at: Date | null;
  ip_address: string;
  created_at: Date;
  updated_at: Date;
}
