import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException, ForbiddenException } from '@nestjs/common';
import { ScreeningsController } from '../src/screenings/screenings.controller';
import { ScreeningsService } from '../src/screenings/screenings.service';

describe('ScreeningsController', () => {
  let controller: ScreeningsController;
  let screeningsService: ScreeningsService;

  const mockUser = {
    _id: '507f1f77bcf86cd799439011',
    phone: '+919876543210',
    name: 'Test User',
  };

  const mockScreening = {
    _id: '507f1f77bcf86cd799439022',
    user_id: '507f1f77bcf86cd799439011',
    screening_type: 'PHQ9',
    total_score: 10,
    severity: 'moderate',
    safety_flag: false,
    recommended_action: 'tele_manas',
    language: 'te',
    session_duration_seconds: 300,
    created_at: new Date(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ScreeningsController],
      providers: [
        {
          provide: ScreeningsService,
          useValue: {
            create: jest.fn(),
            findAllByUser: jest.fn(),
            findById: jest.fn(),
            getTrends: jest.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get<ScreeningsController>(ScreeningsController);
    screeningsService = module.get<ScreeningsService>(ScreeningsService);
  });

  describe('POST /screenings', () => {
    it('should call create with correct arguments', async () => {
      const dto = {
        screening_type: 'PHQ9',
        responses: [],
        total_score: 10,
        severity: 'moderate',
        safety_flag: false,
        recommended_action: 'tele_manas',
        language: 'te',
        session_duration_seconds: 300,
      };

      jest.spyOn(screeningsService, 'create').mockResolvedValue(mockScreening as never);

      const result = await controller.create(mockUser as never, dto as never);

      expect(result).toBe(mockScreening);
      expect(screeningsService.create).toHaveBeenCalledWith(
        '507f1f77bcf86cd799439011',
        dto,
        mockUser,
      );
    });
  });

  describe('GET /screenings', () => {
    it('should call findAllByUser with default pagination', async () => {
      const mockResult = { screenings: [mockScreening], total: 1 };
      jest.spyOn(screeningsService, 'findAllByUser').mockResolvedValue(mockResult as never);

      const result = await controller.findAll(mockUser as never, {});

      expect(result).toBe(mockResult);
      expect(screeningsService.findAllByUser).toHaveBeenCalledWith(
        '507f1f77bcf86cd799439011',
        0,
        20,
      );
    });

    it('should pass custom pagination parameters', async () => {
      const mockResult = { screenings: [], total: 0 };
      jest.spyOn(screeningsService, 'findAllByUser').mockResolvedValue(mockResult as never);

      await controller.findAll(mockUser as never, { offset: 10, limit: 5 });

      expect(screeningsService.findAllByUser).toHaveBeenCalledWith(
        '507f1f77bcf86cd799439011',
        10,
        5,
      );
    });
  });

  describe('GET /screenings/trends', () => {
    it('should call getTrends with user id', async () => {
      const mockTrends = {
        scores_over_time: [],
        severity_distribution: [],
        average_duration: 0,
        total_screenings: 0,
      };
      jest.spyOn(screeningsService, 'getTrends').mockResolvedValue(mockTrends);

      const result = await controller.getTrends(mockUser as never);

      expect(result).toBe(mockTrends);
      expect(screeningsService.getTrends).toHaveBeenCalledWith('507f1f77bcf86cd799439011');
    });
  });

  describe('GET /screenings/:id', () => {
    it('should call findById with correct arguments', async () => {
      jest.spyOn(screeningsService, 'findById').mockResolvedValue(mockScreening as never);

      const result = await controller.findOne(mockUser as never, '507f1f77bcf86cd799439022');

      expect(result).toBe(mockScreening);
      expect(screeningsService.findById).toHaveBeenCalledWith(
        '507f1f77bcf86cd799439022',
        '507f1f77bcf86cd799439011',
      );
    });

    it('should propagate NotFoundException', async () => {
      jest
        .spyOn(screeningsService, 'findById')
        .mockRejectedValue(new NotFoundException('Screening not found'));

      await expect(
        controller.findOne(mockUser as never, 'nonexistent'),
      ).rejects.toThrow(NotFoundException);
    });

    it('should propagate ForbiddenException', async () => {
      jest
        .spyOn(screeningsService, 'findById')
        .mockRejectedValue(new ForbiddenException('Access denied'));

      await expect(
        controller.findOne(mockUser as never, '507f1f77bcf86cd799439022'),
      ).rejects.toThrow(ForbiddenException);
    });
  });
});
