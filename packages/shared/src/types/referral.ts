import type { Severity } from './screening';

export type ReferralType = 'tele_manas' | 'dmhp' | 'emergency' | 'asha_followup';

export type ReferralStatus = 'pending' | 'acknowledged' | 'completed';

export type SmsDeliveryStatus = 'sent' | 'delivered' | 'failed';

export interface Referral {
  _id: string;
  screening_id: string;
  user_id: string;
  type: ReferralType;
  status: ReferralStatus;
  asha_notified_at: string | null;
  tele_manas_connected_at: string | null;
  notes: string;
  created_at: string;
}

export interface AshaAlert {
  _id: string;
  asha_phone: string;
  user_id: string;
  screening_id: string;
  severity: Severity;
  safety_flag: boolean;
  sms_sent_at: string;
  sms_delivery_status: SmsDeliveryStatus;
  created_at: string;
}
