import { Injectable, Logger } from '@nestjs/common';
import { InjectModel, InjectConnection } from '@nestjs/mongoose';
import { Model, Connection } from 'mongoose';
import { AuditService } from '../audit/audit.service';
import { ConsentService } from '../consent/consent.service';
import { UsersService } from '../users/users.service';
import {
  AnonymizedSafetyRecordEntity,
  AnonymizedSafetyRecordDocument,
} from './schemas/anonymized-safety-record.schema';

export interface DeletionResult {
  safety_records_preserved: number;
  screenings_deleted: number;
  referrals_deleted: number;
  alerts_deleted: number;
  consents_deleted: number;
  user_deleted: boolean;
}

@Injectable()
export class DataDeletionService {
  private readonly logger = new Logger(DataDeletionService.name);

  constructor(
    @InjectModel(AnonymizedSafetyRecordEntity.name)
    private readonly anonymizedSafetyRecordModel: Model<AnonymizedSafetyRecordDocument>,
    @InjectConnection()
    private readonly connection: Connection,
    private readonly auditService: AuditService,
    private readonly consentService: ConsentService,
    private readonly usersService: UsersService,
  ) {}

  async deleteAllUserData(userId: string, ip: string): Promise<DeletionResult> {
    await this.auditService.log({
      user_id: userId,
      action: 'DATA_DELETION_REQUESTED',
      resource: 'user',
      resource_id: userId,
      ip_address: ip,
    });

    const result: DeletionResult = {
      safety_records_preserved: 0,
      screenings_deleted: 0,
      referrals_deleted: 0,
      alerts_deleted: 0,
      consents_deleted: 0,
      user_deleted: false,
    };

    // Preserve safety-flagged screenings as anonymized records
    result.safety_records_preserved = await this.preserveSafetyRecords(userId);

    // Delete screenings (collection may not exist yet — EPIC 5)
    result.screenings_deleted = await this.deleteFromCollection('screenings', { user_id: userId });

    // Delete referrals (collection may not exist yet — EPIC 7)
    result.referrals_deleted = await this.deleteFromCollection('referrals', { user_id: userId });

    // Delete asha_alerts (collection may not exist yet — EPIC 7)
    result.alerts_deleted = await this.deleteFromCollection('asha_alerts', { user_id: userId });

    // Delete consents
    result.consents_deleted = await this.consentService.deleteByUser(userId);

    // Delete user
    try {
      const user = await this.usersService.findById(userId);
      await user.deleteOne();
      result.user_deleted = true;
    } catch {
      this.logger.warn(`User ${userId} not found during deletion`);
    }

    await this.auditService.log({
      user_id: userId,
      action: 'DATA_DELETION_COMPLETED',
      resource: 'user',
      resource_id: userId,
      ip_address: ip,
      metadata: { ...result },
    });

    return result;
  }

  private async preserveSafetyRecords(userId: string): Promise<number> {
    const db = this.connection.db;
    if (!db) {
      return 0;
    }

    try {
      const collections = await db.listCollections({ name: 'screenings' }).toArray();
      if (collections.length === 0) {
        return 0;
      }

      const screenings = await db
        .collection('screenings')
        .find({ user_id: userId, safety_flag: true })
        .toArray();

      if (screenings.length === 0) {
        return 0;
      }

      const anonymized = screenings.map((s) => ({
        original_screening_id: String(s['_id']),
        screening_type: s['screening_type'] ?? 'phq9',
        severity: s['severity'] ?? 'minimal',
        safety_flag: true,
        screening_created_at: s['created_at'] ?? new Date(),
        anonymized_at: new Date(),
        district: s['district'] ?? '',
        state: s['state'] ?? '',
      }));

      await this.anonymizedSafetyRecordModel.insertMany(anonymized);
      return anonymized.length;
    } catch (error) {
      this.logger.error('Failed to preserve safety records', error instanceof Error ? error.stack : error);
      return 0;
    }
  }

  private async deleteFromCollection(
    collectionName: string,
    filter: Record<string, unknown>,
  ): Promise<number> {
    const db = this.connection.db;
    if (!db) {
      return 0;
    }

    try {
      const collections = await db.listCollections({ name: collectionName }).toArray();
      if (collections.length === 0) {
        return 0;
      }

      const result = await db.collection(collectionName).deleteMany(filter);
      return result.deletedCount;
    } catch (error) {
      this.logger.warn(`Failed to delete from ${collectionName}`, error instanceof Error ? error.stack : error);
      return 0;
    }
  }
}
