import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { AuditService } from '../src/audit/audit.service';
import { AuditLogEntity } from '../src/audit/schemas/audit-log.schema';

describe('AuditService', () => {
  let service: AuditService;
  let mockAuditLogModel: Record<string, jest.Mock>;

  beforeEach(async () => {
    mockAuditLogModel = {
      create: jest.fn().mockResolvedValue({}),
      find: jest.fn().mockReturnValue({
        sort: jest.fn().mockReturnValue({
          limit: jest.fn().mockReturnValue({
            exec: jest.fn().mockResolvedValue([]),
          }),
        }),
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuditService,
        {
          provide: getModelToken(AuditLogEntity.name),
          useValue: mockAuditLogModel,
        },
      ],
    }).compile();

    service = module.get<AuditService>(AuditService);
    jest.clearAllMocks();
  });

  describe('log', () => {
    it('should create an audit log entry', async () => {
      mockAuditLogModel['create'].mockResolvedValue({});

      await service.log({
        user_id: 'user-123',
        action: 'CREATE',
        resource: 'screening',
        ip_address: '127.0.0.1',
        user_agent: 'test-agent',
      });

      expect(mockAuditLogModel['create']).toHaveBeenCalledWith(
        expect.objectContaining({
          user_id: 'user-123',
          action: 'CREATE',
          resource: 'screening',
          ip_address: '127.0.0.1',
          user_agent: 'test-agent',
        }),
      );
    });

    it('should set defaults for optional fields', async () => {
      mockAuditLogModel['create'].mockResolvedValue({});

      await service.log({
        user_id: 'user-123',
        action: 'READ',
        resource: 'user',
      });

      expect(mockAuditLogModel['create']).toHaveBeenCalledWith(
        expect.objectContaining({
          ip_address: '',
          user_agent: '',
          resource_id: null,
          metadata: null,
        }),
      );
    });

    it('should not throw when create fails (fire-and-forget)', async () => {
      mockAuditLogModel['create'].mockRejectedValue(new Error('DB error'));

      await expect(
        service.log({
          user_id: 'user-123',
          action: 'CREATE',
          resource: 'screening',
        }),
      ).resolves.not.toThrow();
    });
  });

  describe('findByUser', () => {
    it('should return audit logs for a user sorted by created_at desc', async () => {
      const mockLogs = [
        { user_id: 'user-123', action: 'CREATE', created_at: new Date() },
        { user_id: 'user-123', action: 'READ', created_at: new Date() },
      ];

      const execMock = jest.fn().mockResolvedValue(mockLogs);
      const limitMock = jest.fn().mockReturnValue({ exec: execMock });
      const sortMock = jest.fn().mockReturnValue({ limit: limitMock });
      mockAuditLogModel['find'].mockReturnValue({ sort: sortMock });

      const result = await service.findByUser('user-123');

      expect(mockAuditLogModel['find']).toHaveBeenCalledWith({ user_id: 'user-123' });
      expect(sortMock).toHaveBeenCalledWith({ created_at: -1 });
      expect(limitMock).toHaveBeenCalledWith(100);
      expect(result).toEqual(mockLogs);
    });
  });
});
