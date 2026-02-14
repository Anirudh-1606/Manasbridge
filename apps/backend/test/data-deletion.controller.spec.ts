import { Test, TestingModule } from '@nestjs/testing';
import { DataDeletionController } from '../src/data-deletion/data-deletion.controller';
import { DataDeletionService, DeletionResult } from '../src/data-deletion/data-deletion.service';

describe('DataDeletionController', () => {
  let controller: DataDeletionController;
  let mockDeletionService: { deleteAllUserData: jest.Mock };

  beforeEach(async () => {
    mockDeletionService = {
      deleteAllUserData: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [DataDeletionController],
      providers: [
        {
          provide: DataDeletionService,
          useValue: mockDeletionService,
        },
      ],
    }).compile();

    controller = module.get<DataDeletionController>(DataDeletionController);
    jest.clearAllMocks();
  });

  const mockReq = {
    user: { sub: 'user-1' },
    ip: '127.0.0.1',
  } as { user: { sub: string }; ip: string };

  describe('DELETE /users/me/data', () => {
    it('should call deleteAllUserData with user id and ip', async () => {
      const expectedResult: DeletionResult = {
        safety_records_preserved: 1,
        screenings_deleted: 5,
        referrals_deleted: 2,
        alerts_deleted: 3,
        consents_deleted: 3,
        user_deleted: true,
      };
      mockDeletionService.deleteAllUserData.mockResolvedValue(expectedResult);

      const result = await controller.deleteMyData(mockReq as never);

      expect(mockDeletionService.deleteAllUserData).toHaveBeenCalledWith('user-1', '127.0.0.1');
      expect(result).toEqual(expectedResult);
    });

    it('should pass through service errors', async () => {
      mockDeletionService.deleteAllUserData.mockRejectedValue(new Error('DB failure'));

      await expect(controller.deleteMyData(mockReq as never)).rejects.toThrow('DB failure');
    });
  });
});
