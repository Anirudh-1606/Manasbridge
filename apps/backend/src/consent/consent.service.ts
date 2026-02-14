import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import type { ConsentScope, ConsentStatus } from '@manasbridge/shared';
import { AuditService } from '../audit/audit.service';
import { ConsentEntity, ConsentDocument } from './schemas/consent.schema';

const ALL_SCOPES: ConsentScope[] = ['data_collection', 'asha_notifications', 'analytics'];

const DEFAULT_GRANTS: Record<ConsentScope, boolean> = {
  data_collection: true,
  asha_notifications: false,
  analytics: false,
};

@Injectable()
export class ConsentService {
  constructor(
    @InjectModel(ConsentEntity.name)
    private readonly consentModel: Model<ConsentDocument>,
    private readonly auditService: AuditService,
  ) {}

  async getConsentStatus(userId: string): Promise<ConsentStatus> {
    const records = await this.consentModel.find({ user_id: userId }).exec();

    const status: ConsentStatus = {
      data_collection: false,
      asha_notifications: false,
      analytics: false,
    };

    for (const record of records) {
      status[record.scope] = record.granted;
    }

    return status;
  }

  async updateConsent(userId: string, scope: ConsentScope, granted: boolean, ip: string): Promise<ConsentDocument> {
    const now = new Date();

    const record = await this.consentModel.findOneAndUpdate(
      { user_id: userId, scope },
      {
        $set: {
          granted,
          granted_at: granted ? now : null,
          revoked_at: granted ? null : now,
          ip_address: ip,
          updated_at: now,
        },
        $setOnInsert: {
          user_id: userId,
          scope,
          created_at: now,
        },
      },
      { upsert: true, new: true },
    ).exec();

    await this.auditService.log({
      user_id: userId,
      action: granted ? 'CONSENT_GRANTED' : 'CONSENT_REVOKED',
      resource: 'consent',
      ip_address: ip,
      metadata: { scope },
    });

    return record;
  }

  async initializeConsents(userId: string, ip: string): Promise<void> {
    const ops = ALL_SCOPES.map((scope) => ({
      updateOne: {
        filter: { user_id: userId, scope },
        update: {
          $setOnInsert: {
            user_id: userId,
            scope,
            granted: DEFAULT_GRANTS[scope],
            granted_at: DEFAULT_GRANTS[scope] ? new Date() : null,
            revoked_at: null,
            ip_address: ip,
            created_at: new Date(),
            updated_at: new Date(),
          },
        },
        upsert: true,
      },
    }));

    await this.consentModel.bulkWrite(ops);
  }

  async deleteByUser(userId: string): Promise<number> {
    const result = await this.consentModel.deleteMany({ user_id: userId }).exec();
    return result.deletedCount;
  }
}
