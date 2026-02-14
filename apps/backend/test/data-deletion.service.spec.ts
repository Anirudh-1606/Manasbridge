import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken, getConnectionToken } from '@nestjs/mongoose';
import { DataDeletionService } from '../src/data-deletion/data-deletion.service';
import { AnonymizedSafetyRecordEntity } from '../src/data-deletion/schemas/anonymized-safety-record.schema';
import { AuditService } from '../src/audit/audit.service';
import { ConsentService } from '../src/consent/consent.service';
import { UsersService } from '../src/users/users.service';

describe('DataDeletionService', () => {
  let service: DataDeletionService;
  let mockAnonymizedModel: Record<string, jest.Mock>;
  let mockAuditService: { log: jest.Mock };
  let mockConsentService: { deleteByUser: jest.Mock };
  let mockUsersService: { findById: jest.Mock };
  let mockConnection: { db: Record<string, jest.Mock> | null };

  function setupConnection(options: {
    collections?: string[];
    screenings?: Array<Record<string, unknown>>;
    deleteCount?: number;
  } = {}) {
    const { collections = [], screenings = [], deleteCount = 0 } = options;

    mockConnection.db = {
      listCollections: jest.fn().mockImplementation((filter: { name: string }) => ({
        toArray: jest.fn().mockResolvedValue(
          collections.includes(filter.name) ? [{ name: filter.name }] : [],
        ),
      })),
      collection: jest.fn().mockReturnValue({
        find: jest.fn().mockReturnValue({
          toArray: jest.fn().mockResolvedValue(screenings),
        }),
        deleteMany: jest.fn().mockResolvedValue({ deletedCount: deleteCount }),
      }),
    };
  }

  beforeEach(async () => {
    mockAnonymizedModel = {
      insertMany: jest.fn().mockResolvedValue([]),
    };

    mockAuditService = {
      log: jest.fn().mockResolvedValue(undefined),
    };

    mockConsentService = {
      deleteByUser: jest.fn().mockResolvedValue(2),
    };

    mockUsersService = {
      findById: jest.fn().mockResolvedValue({
        deleteOne: jest.fn().mockResolvedValue({}),
      }),
    };

    mockConnection = { db: null };
    setupConnection();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DataDeletionService,
        {
          provide: getModelToken(AnonymizedSafetyRecordEntity.name),
          useValue: mockAnonymizedModel,
        },
        {
          provide: getConnectionToken(),
          useValue: mockConnection,
        },
        {
          provide: AuditService,
          useValue: mockAuditService,
        },
        {
          provide: ConsentService,
          useValue: mockConsentService,
        },
        {
          provide: UsersService,
          useValue: mockUsersService,
        },
      ],
    }).compile();

    service = module.get<DataDeletionService>(DataDeletionService);
    jest.clearAllMocks();
  });

  describe('deleteAllUserData', () => {
    it('should log DATA_DELETION_REQUESTED at start', async () => {
      setupConnection();
      await service.deleteAllUserData('user-1', '127.0.0.1');

      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'DATA_DELETION_REQUESTED',
          user_id: 'user-1',
        }),
      );
    });

    it('should log DATA_DELETION_COMPLETED at end', async () => {
      setupConnection();
      await service.deleteAllUserData('user-1', '127.0.0.1');

      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'DATA_DELETION_COMPLETED',
          user_id: 'user-1',
        }),
      );
    });

    it('should delete consents via ConsentService', async () => {
      setupConnection();
      const result = await service.deleteAllUserData('user-1', '127.0.0.1');

      expect(mockConsentService.deleteByUser).toHaveBeenCalledWith('user-1');
      expect(result.consents_deleted).toBe(2);
    });

    it('should delete user via UsersService', async () => {
      const mockDeleteOne = jest.fn().mockResolvedValue({});
      mockUsersService.findById.mockResolvedValue({ deleteOne: mockDeleteOne });
      setupConnection();

      const result = await service.deleteAllUserData('user-1', '127.0.0.1');

      expect(mockUsersService.findById).toHaveBeenCalledWith('user-1');
      expect(mockDeleteOne).toHaveBeenCalled();
      expect(result.user_deleted).toBe(true);
    });

    it('should handle user not found gracefully', async () => {
      mockUsersService.findById.mockRejectedValue(new Error('User not found'));
      setupConnection();

      const result = await service.deleteAllUserData('user-1', '127.0.0.1');

      expect(result.user_deleted).toBe(false);
    });

    it('should handle missing collections gracefully', async () => {
      setupConnection({ collections: [] });

      const result = await service.deleteAllUserData('user-1', '127.0.0.1');

      expect(result.screenings_deleted).toBe(0);
      expect(result.referrals_deleted).toBe(0);
      expect(result.alerts_deleted).toBe(0);
    });

    it('should delete from existing collections', async () => {
      setupConnection({
        collections: ['screenings', 'referrals', 'asha_alerts'],
        deleteCount: 5,
      });

      const result = await service.deleteAllUserData('user-1', '127.0.0.1');

      expect(result.screenings_deleted).toBe(5);
      expect(result.referrals_deleted).toBe(5);
      expect(result.alerts_deleted).toBe(5);
    });

    it('should preserve safety-flagged screenings before deletion', async () => {
      const safetyScreenings = [
        {
          _id: 'screening-1',
          screening_type: 'phq9',
          severity: 'severe',
          safety_flag: true,
          created_at: new Date('2024-01-01'),
          district: 'Warangal',
          state: 'Telangana',
        },
      ];

      setupConnection({
        collections: ['screenings'],
        screenings: safetyScreenings,
        deleteCount: 3,
      });

      const result = await service.deleteAllUserData('user-1', '127.0.0.1');

      expect(mockAnonymizedModel['insertMany']).toHaveBeenCalledWith([
        expect.objectContaining({
          original_screening_id: 'screening-1',
          screening_type: 'phq9',
          severity: 'severe',
          safety_flag: true,
          district: 'Warangal',
          state: 'Telangana',
        }),
      ]);
      expect(result.safety_records_preserved).toBe(1);
    });

    it('should handle null db gracefully', async () => {
      mockConnection.db = null;

      const result = await service.deleteAllUserData('user-1', '127.0.0.1');

      expect(result.screenings_deleted).toBe(0);
      expect(result.safety_records_preserved).toBe(0);
    });

    it('should return full DeletionResult summary', async () => {
      setupConnection({
        collections: ['screenings'],
        deleteCount: 2,
      });
      mockConsentService.deleteByUser.mockResolvedValue(3);

      const result = await service.deleteAllUserData('user-1', '127.0.0.1');

      expect(result).toEqual(
        expect.objectContaining({
          safety_records_preserved: 0,
          screenings_deleted: 2,
          consents_deleted: 3,
          user_deleted: true,
        }),
      );
    });
  });
});
