export type AuditAction =
  | 'CREATE'
  | 'READ'
  | 'UPDATE'
  | 'DELETE'
  | 'LOGIN'
  | 'CONSENT_GRANTED'
  | 'CONSENT_REVOKED'
  | 'DATA_DELETION_REQUESTED'
  | 'DATA_DELETION_COMPLETED';

export type AuditResource =
  | 'user'
  | 'screening'
  | 'referral'
  | 'alert'
  | 'consent'
  | 'auth';

export interface AuditLogEntry {
  user_id: string;
  action: AuditAction;
  resource: AuditResource;
  resource_id?: string;
  ip_address: string;
  user_agent: string;
  metadata?: Record<string, unknown>;
  created_at: Date;
}
