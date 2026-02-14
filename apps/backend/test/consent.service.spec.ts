import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { ConsentService } from '../src/consent/consent.service';
import { ConsentEntity } from '../src/consent/schemas/consent.schema';
import { AuditService } from '../src/audit/audit.service';

describe('ConsentService', () => {
  let service: ConsentService;
  let mockConsentModel: Record<string, jest.Mock>;
  let mockAuditService: { log: jest.Mock };

  beforeEach(async () => {
    mockConsentModel = {
      find: jest.fn().mockReturnValue({
        exec: jest.fn().mockResolvedValue([]),
      }),
      findOneAndUpdate: jest.fn().mockReturnValue({
        exec: jest.fn().mockResolvedValue({}),
      }),
      deleteMany: jest.fn().mockReturnValue({
        exec: jest.fn().mockResolvedValue({ deletedCount: 0 }),
      }),
      bulkWrite: jest.fn().mockResolvedValue({}),
    };

    mockAuditService = {
      log: jest.fn().mockResolvedValue(undefined),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ConsentService,
        {
          provide: getModelToken(ConsentEntity.name),
          useValue: mockConsentModel,
        },
        {
          provide: AuditService,
          useValue: mockAuditService,
        },
      ],
    }).compile();

    service = module.get<ConsentService>(ConsentService);
    jest.clearAllMocks();
  });

  describe('getConsentStatus', () => {
    it('should return all scopes as false when no records exist', async () => {
      mockConsentModel['find'].mockReturnValue({
        exec: jest.fn().mockResolvedValue([]),
      });

      const result = await service.getConsentStatus('user-1');

      expect(result).toEqual({
        data_collection: false,
        asha_notifications: false,
        analytics: false,
      });
    });

    it('should return correct statuses from existing records', async () => {
      mockConsentModel['find'].mockReturnValue({
        exec: jest.fn().mockResolvedValue([
          { scope: 'data_collection', granted: true },
          { scope: 'asha_notifications', granted: false },
          { scope: 'analytics', granted: true },
        ]),
      });

      const result = await service.getConsentStatus('user-1');

      expect(result).toEqual({
        data_collection: true,
        asha_notifications: false,
        analytics: true,
      });
    });
  });

  describe('updateConsent', () => {
    it('should upsert consent and log CONSENT_GRANTED when granting', async () => {
      const mockRecord = { user_id: 'user-1', scope: 'analytics', granted: true };
      mockConsentModel['findOneAndUpdate'].mockReturnValue({
        exec: jest.fn().mockResolvedValue(mockRecord),
      });

      const result = await service.updateConsent('user-1', 'analytics', true, '127.0.0.1');

      expect(mockConsentModel['findOneAndUpdate']).toHaveBeenCalledWith(
        { user_id: 'user-1', scope: 'analytics' },
        expect.objectContaining({
          $set: expect.objectContaining({ granted: true }),
        }),
        { upsert: true, new: true },
      );
      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'CONSENT_GRANTED',
          resource: 'consent',
          metadata: { scope: 'analytics' },
        }),
      );
      expect(result).toEqual(mockRecord);
    });

    it('should log CONSENT_REVOKED when revoking', async () => {
      mockConsentModel['findOneAndUpdate'].mockReturnValue({
        exec: jest.fn().mockResolvedValue({}),
      });

      await service.updateConsent('user-1', 'data_collection', false, '10.0.0.1');

      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'CONSENT_REVOKED',
          metadata: { scope: 'data_collection' },
        }),
      );
    });
  });

  describe('initializeConsents', () => {
    it('should bulk upsert default consents for all scopes', async () => {
      await service.initializeConsents('user-1', '127.0.0.1');

      expect(mockConsentModel['bulkWrite']).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({
            updateOne: expect.objectContaining({
              filter: { user_id: 'user-1', scope: 'data_collection' },
              upsert: true,
            }),
          }),
          expect.objectContaining({
            updateOne: expect.objectContaining({
              filter: { user_id: 'user-1', scope: 'asha_notifications' },
              upsert: true,
            }),
          }),
          expect.objectContaining({
            updateOne: expect.objectContaining({
              filter: { user_id: 'user-1', scope: 'analytics' },
              upsert: true,
            }),
          }),
        ]),
      );
    });

    it('should default data_collection to granted=true', async () => {
      await service.initializeConsents('user-1', '127.0.0.1');

      const ops = mockConsentModel['bulkWrite'].mock.calls[0][0] as Array<{
        updateOne: { filter: { scope: string }; update: { $setOnInsert: { granted: boolean } } };
      }>;
      const dcOp = ops.find((op) => op.updateOne.filter.scope === 'data_collection');
      expect(dcOp?.updateOne.update.$setOnInsert.granted).toBe(true);
    });

    it('should default asha_notifications and analytics to granted=false', async () => {
      await service.initializeConsents('user-1', '127.0.0.1');

      const ops = mockConsentModel['bulkWrite'].mock.calls[0][0] as Array<{
        updateOne: { filter: { scope: string }; update: { $setOnInsert: { granted: boolean } } };
      }>;
      const ashaOp = ops.find((op) => op.updateOne.filter.scope === 'asha_notifications');
      const analyticsOp = ops.find((op) => op.updateOne.filter.scope === 'analytics');
      expect(ashaOp?.updateOne.update.$setOnInsert.granted).toBe(false);
      expect(analyticsOp?.updateOne.update.$setOnInsert.granted).toBe(false);
    });
  });

  describe('deleteByUser', () => {
    it('should delete all consent records for a user', async () => {
      mockConsentModel['deleteMany'].mockReturnValue({
        exec: jest.fn().mockResolvedValue({ deletedCount: 3 }),
      });

      const result = await service.deleteByUser('user-1');

      expect(mockConsentModel['deleteMany']).toHaveBeenCalledWith({ user_id: 'user-1' });
      expect(result).toBe(3);
    });
  });
});
