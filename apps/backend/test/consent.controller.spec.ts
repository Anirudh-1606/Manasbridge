import { Test, TestingModule } from '@nestjs/testing';
import { ConsentController } from '../src/consent/consent.controller';
import { ConsentService } from '../src/consent/consent.service';

describe('ConsentController', () => {
  let controller: ConsentController;
  let mockConsentService: Record<string, jest.Mock>;

  beforeEach(async () => {
    mockConsentService = {
      getConsentStatus: jest.fn(),
      updateConsent: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [ConsentController],
      providers: [
        {
          provide: ConsentService,
          useValue: mockConsentService,
        },
      ],
    }).compile();

    controller = module.get<ConsentController>(ConsentController);
    jest.clearAllMocks();
  });

  const mockReq = {
    user: { sub: 'user-1' },
    ip: '127.0.0.1',
  } as { user: { sub: string }; ip: string };

  describe('GET /consent', () => {
    it('should return current consent status', async () => {
      const expectedStatus = {
        data_collection: true,
        asha_notifications: false,
        analytics: false,
      };
      mockConsentService['getConsentStatus'].mockResolvedValue(expectedStatus);

      const result = await controller.getConsent(mockReq as never);

      expect(mockConsentService['getConsentStatus']).toHaveBeenCalledWith('user-1');
      expect(result).toEqual(expectedStatus);
    });
  });

  describe('PUT /consent', () => {
    it('should update consent and return new status', async () => {
      const updatedStatus = {
        data_collection: true,
        asha_notifications: true,
        analytics: false,
      };
      mockConsentService['updateConsent'].mockResolvedValue({});
      mockConsentService['getConsentStatus'].mockResolvedValue(updatedStatus);

      const result = await controller.updateConsent(
        { scope: 'asha_notifications' as const, granted: true },
        mockReq as never,
      );

      expect(mockConsentService['updateConsent']).toHaveBeenCalledWith(
        'user-1',
        'asha_notifications',
        true,
        '127.0.0.1',
      );
      expect(result).toEqual(updatedStatus);
    });
  });
});
