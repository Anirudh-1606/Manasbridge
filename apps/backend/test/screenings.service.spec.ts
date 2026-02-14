import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { NotFoundException, ForbiddenException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Types } from 'mongoose';
import { ScreeningsService } from '../src/screenings/screenings.service';
import { ScreeningEntity } from '../src/screenings/schemas/screening.schema';
import { UsersService } from '../src/users/users.service';
import { SCREENING_CREATED_EVENT } from '../src/screenings/events/screening-created.event';

describe('ScreeningsService', () => {
  let service: ScreeningsService;
  let mockEventEmitter: { emit: jest.Mock };
  let mockUsersService: { updateLastScreeningAt: jest.Mock };

  const userId = '507f1f77bcf86cd799439011';
  const screeningId = '507f1f77bcf86cd799439022';

  const mockUser = {
    _id: userId,
    phone: '+919876543210',
    name: 'Test User',
  };

  function buildPhq9Responses(scores: number[]) {
    return scores.map((score, i) => ({
      question_number: i + 1,
      score,
      raw_user_response: `Response ${i + 1}`,
      ai_question_asked: `Question ${i + 1}`,
    }));
  }

  function buildGad7Responses(scores: number[]) {
    return scores.map((score, i) => ({
      question_number: i + 1,
      score,
      raw_user_response: `Response ${i + 1}`,
      ai_question_asked: `Question ${i + 1}`,
    }));
  }

  const mockScreeningModel = {
    find: jest.fn(),
    findById: jest.fn(),
    countDocuments: jest.fn(),
    aggregate: jest.fn(),
  };

  const MockScreeningModelClass = jest.fn().mockImplementation((data: Record<string, unknown>) => ({
    ...data,
    _id: new Types.ObjectId(screeningId),
    save: jest.fn().mockImplementation(function (this: Record<string, unknown>) {
      return Promise.resolve(this);
    }),
  }));
  Object.assign(MockScreeningModelClass, mockScreeningModel);

  beforeEach(async () => {
    mockEventEmitter = { emit: jest.fn() };
    mockUsersService = { updateLastScreeningAt: jest.fn().mockResolvedValue(undefined) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ScreeningsService,
        {
          provide: getModelToken(ScreeningEntity.name),
          useValue: MockScreeningModelClass,
        },
        {
          provide: UsersService,
          useValue: mockUsersService,
        },
        {
          provide: EventEmitter2,
          useValue: mockEventEmitter,
        },
      ],
    }).compile();

    service = module.get<ScreeningsService>(ScreeningsService);
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a valid PHQ9 screening with correct server-computed values', async () => {
      // PHQ9: 9 questions, scores [0,1,2,1,0,1,2,1,0] = total 8 = mild
      const responses = buildPhq9Responses([0, 1, 2, 1, 0, 1, 2, 1, 0]);
      const dto = {
        screening_type: 'PHQ9',
        responses,
        total_score: 8,
        severity: 'mild',
        safety_flag: false,
        recommended_action: 'self_care',
        language: 'te',
        session_duration_seconds: 300,
      };

      const result = await service.create(userId, dto, mockUser as never);

      expect(result.total_score).toBe(8);
      expect(result.severity).toBe('mild');
      expect(result.safety_flag).toBe(false);
      expect(mockUsersService.updateLastScreeningAt).toHaveBeenCalledWith(userId);
    });

    it('should save with server-computed values when client total_score mismatches', async () => {
      // Responses sum to 5, but client claims 10
      const responses = buildPhq9Responses([0, 1, 1, 1, 0, 1, 1, 0, 0]);
      const dto = {
        screening_type: 'PHQ9',
        responses,
        total_score: 10, // Wrong! Actual sum is 5
        severity: 'moderate', // Wrong for score 5
        safety_flag: false,
        recommended_action: 'tele_manas',
        language: 'en',
        session_duration_seconds: 250,
      };

      const result = await service.create(userId, dto, mockUser as never);

      expect(result.total_score).toBe(5); // Server-computed
      expect(result.severity).toBe('mild'); // Server-computed for score 5
    });

    it('should escalate safety flag when Q9 >= 1 even if client says false', async () => {
      // Q9 (last response) has score 1 → safety flag
      const responses = buildPhq9Responses([0, 0, 0, 0, 0, 0, 0, 0, 1]);
      const dto = {
        screening_type: 'PHQ9',
        responses,
        total_score: 1,
        severity: 'minimal',
        safety_flag: false, // Client says false, but Q9=1
        recommended_action: 'self_care',
        language: 'hi',
        session_duration_seconds: 200,
      };

      const result = await service.create(userId, dto, mockUser as never);

      expect(result.safety_flag).toBe(true);
      expect(result.recommended_action).toBe('emergency');
    });

    it('should never de-escalate safety flag when client says true but Q9 = 0', async () => {
      const responses = buildPhq9Responses([1, 1, 1, 1, 1, 1, 1, 1, 0]);
      const dto = {
        screening_type: 'PHQ9',
        responses,
        total_score: 8,
        severity: 'mild',
        safety_flag: true, // Client says true
        recommended_action: 'emergency',
        language: 'en',
        session_duration_seconds: 180,
      };

      const result = await service.create(userId, dto, mockUser as never);

      expect(result.safety_flag).toBe(true); // Preserved, never de-escalated
      expect(result.recommended_action).toBe('emergency');
    });

    it('should emit event for moderate+ severity', async () => {
      // PHQ9 total = 12 → moderate
      const responses = buildPhq9Responses([2, 2, 1, 1, 1, 1, 2, 1, 1]);
      const dto = {
        screening_type: 'PHQ9',
        responses,
        total_score: 12,
        severity: 'moderate',
        safety_flag: false,
        recommended_action: 'tele_manas',
        language: 'te',
        session_duration_seconds: 400,
      };

      await service.create(userId, dto, mockUser as never);

      expect(mockEventEmitter.emit).toHaveBeenCalledWith(
        SCREENING_CREATED_EVENT,
        expect.objectContaining({ user: mockUser }),
      );
    });

    it('should emit event when safety flag is true even with minimal severity', async () => {
      // Q9 = 1 → safety flag, total = 1 → minimal
      const responses = buildPhq9Responses([0, 0, 0, 0, 0, 0, 0, 0, 1]);
      const dto = {
        screening_type: 'PHQ9',
        responses,
        total_score: 1,
        severity: 'minimal',
        safety_flag: false,
        recommended_action: 'self_care',
        language: 'en',
        session_duration_seconds: 150,
      };

      await service.create(userId, dto, mockUser as never);

      expect(mockEventEmitter.emit).toHaveBeenCalledWith(
        SCREENING_CREATED_EVENT,
        expect.objectContaining({ user: mockUser }),
      );
    });

    it('should NOT emit event for mild severity without safety flag', async () => {
      // PHQ9 total = 6 → mild, no safety flag
      const responses = buildPhq9Responses([1, 1, 1, 1, 1, 1, 0, 0, 0]);
      const dto = {
        screening_type: 'PHQ9',
        responses,
        total_score: 6,
        severity: 'mild',
        safety_flag: false,
        recommended_action: 'self_care',
        language: 'en',
        session_duration_seconds: 200,
      };

      await service.create(userId, dto, mockUser as never);

      expect(mockEventEmitter.emit).not.toHaveBeenCalled();
    });

    it('should create a valid GAD7 screening with correct scoring', async () => {
      const responses = buildGad7Responses([1, 2, 1, 0, 1, 2, 1]);
      const dto = {
        screening_type: 'GAD7',
        responses,
        total_score: 8,
        severity: 'mild',
        safety_flag: false,
        recommended_action: 'self_care',
        language: 'ta',
        session_duration_seconds: 280,
      };

      const result = await service.create(userId, dto, mockUser as never);

      expect(result.total_score).toBe(8);
      expect(result.severity).toBe('mild');
      expect(result.safety_flag).toBe(false); // GAD7 has no Q9
      expect(mockUsersService.updateLastScreeningAt).toHaveBeenCalledWith(userId);
    });
  });

  describe('findAllByUser', () => {
    it('should return paginated results sorted by created_at desc', async () => {
      const mockScreenings = [
        { _id: 'id1', total_score: 10 },
        { _id: 'id2', total_score: 5 },
      ];

      MockScreeningModelClass.find = jest.fn().mockReturnValue({
        sort: jest.fn().mockReturnValue({
          skip: jest.fn().mockReturnValue({
            limit: jest.fn().mockReturnValue({
              exec: jest.fn().mockResolvedValue(mockScreenings),
            }),
          }),
        }),
      });
      MockScreeningModelClass.countDocuments = jest.fn().mockReturnValue({
        exec: jest.fn().mockResolvedValue(2),
      });

      const result = await service.findAllByUser(userId, 0, 20);

      expect(result.screenings).toEqual(mockScreenings);
      expect(result.total).toBe(2);
      expect(MockScreeningModelClass.find).toHaveBeenCalledWith({
        user_id: expect.any(Types.ObjectId),
      });
    });

    it('should return empty results for user with no screenings', async () => {
      MockScreeningModelClass.find = jest.fn().mockReturnValue({
        sort: jest.fn().mockReturnValue({
          skip: jest.fn().mockReturnValue({
            limit: jest.fn().mockReturnValue({
              exec: jest.fn().mockResolvedValue([]),
            }),
          }),
        }),
      });
      MockScreeningModelClass.countDocuments = jest.fn().mockReturnValue({
        exec: jest.fn().mockResolvedValue(0),
      });

      const result = await service.findAllByUser(userId, 0, 20);

      expect(result.screenings).toEqual([]);
      expect(result.total).toBe(0);
    });
  });

  describe('findById', () => {
    it('should return screening when found and user matches', async () => {
      const mockScreening = {
        _id: screeningId,
        user_id: { toString: () => userId },
        total_score: 10,
      };

      MockScreeningModelClass.findById = jest.fn().mockReturnValue({
        exec: jest.fn().mockResolvedValue(mockScreening),
      });

      const result = await service.findById(screeningId, userId);

      expect(result).toBe(mockScreening);
    });

    it('should throw NotFoundException when screening does not exist', async () => {
      MockScreeningModelClass.findById = jest.fn().mockReturnValue({
        exec: jest.fn().mockResolvedValue(null),
      });

      await expect(service.findById('nonexistent', userId)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw ForbiddenException when user tries to access another user screening', async () => {
      const otherUserId = '507f1f77bcf86cd799439099';
      const mockScreening = {
        _id: screeningId,
        user_id: { toString: () => otherUserId },
        total_score: 10,
      };

      MockScreeningModelClass.findById = jest.fn().mockReturnValue({
        exec: jest.fn().mockResolvedValue(mockScreening),
      });

      await expect(service.findById(screeningId, userId)).rejects.toThrow(
        ForbiddenException,
      );
    });
  });

  describe('getTrends', () => {
    it('should return aggregated trend data', async () => {
      const mockAggregation = {
        scores_over_time: [
          {
            screening_id: new Types.ObjectId(),
            screening_type: 'PHQ9',
            total_score: 10,
            severity: 'moderate',
            created_at: new Date(),
          },
        ],
        severity_distribution: [{ severity: 'moderate', count: 1 }],
        stats: [{ average_duration: 300, total_screenings: 1 }],
      };

      MockScreeningModelClass.aggregate = jest
        .fn()
        .mockResolvedValue([mockAggregation]);

      const result = await service.getTrends(userId);

      expect(result.scores_over_time).toHaveLength(1);
      expect(result.severity_distribution).toHaveLength(1);
      expect(result.average_duration).toBe(300);
      expect(result.total_screenings).toBe(1);
    });

    it('should return zeroed trends for user with no screenings', async () => {
      MockScreeningModelClass.aggregate = jest.fn().mockResolvedValue([
        {
          scores_over_time: [],
          severity_distribution: [],
          stats: [],
        },
      ]);

      const result = await service.getTrends(userId);

      expect(result.scores_over_time).toEqual([]);
      expect(result.severity_distribution).toEqual([]);
      expect(result.average_duration).toBe(0);
      expect(result.total_screenings).toBe(0);
    });
  });
});
