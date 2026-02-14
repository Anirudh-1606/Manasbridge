import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { NotFoundException } from '@nestjs/common';
import { UsersService } from '../src/users/users.service';
import { UserEntity } from '../src/users/schemas/user.schema';

describe('UsersService', () => {
  let service: UsersService;

  const mockUser = {
    _id: '507f1f77bcf86cd799439011',
    phone: '+919876543210',
    name: 'Test User',
    age: 25,
    gender: 'male',
    language: 'te',
    district: 'Hyderabad',
    state: 'Telangana',
    abha_id: null,
    asha_worker_phone: null,
    emergency_contact_phone: null,
    created_at: new Date(),
    last_screening_at: null,
    consent_given_at: new Date(),
    save: jest.fn(),
  };

  const mockUserModel = {
    findById: jest.fn(),
    findOne: jest.fn(),
    findByIdAndUpdate: jest.fn(),
    constructor: jest.fn(),
  };

  // Make mockUserModel callable as constructor
  const MockUserModelClass = jest.fn().mockImplementation((data: Record<string, unknown>) => ({
    ...mockUser,
    ...data,
    save: jest.fn().mockImplementation(function (this: Record<string, unknown>) {
      return Promise.resolve(this);
    }),
  }));
  Object.assign(MockUserModelClass, mockUserModel);

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        {
          provide: getModelToken(UserEntity.name),
          useValue: MockUserModelClass,
        },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
    jest.clearAllMocks();
  });

  describe('findById', () => {
    it('should return a user by id', async () => {
      MockUserModelClass.findById = jest.fn().mockReturnValue({
        exec: jest.fn().mockResolvedValue(mockUser),
      });

      const result = await service.findById('507f1f77bcf86cd799439011');
      expect(result).toBe(mockUser);
      expect(MockUserModelClass.findById).toHaveBeenCalledWith('507f1f77bcf86cd799439011');
    });

    it('should throw NotFoundException if user not found', async () => {
      MockUserModelClass.findById = jest.fn().mockReturnValue({
        exec: jest.fn().mockResolvedValue(null),
      });

      await expect(service.findById('nonexistent-id')).rejects.toThrow(NotFoundException);
    });
  });

  describe('findByPhone', () => {
    it('should return a user by phone', async () => {
      MockUserModelClass.findOne = jest.fn().mockReturnValue({
        exec: jest.fn().mockResolvedValue(mockUser),
      });

      const result = await service.findByPhone('+919876543210');
      expect(result).toBe(mockUser);
      expect(MockUserModelClass.findOne).toHaveBeenCalledWith({ phone: '+919876543210' });
    });

    it('should return null if user not found', async () => {
      MockUserModelClass.findOne = jest.fn().mockReturnValue({
        exec: jest.fn().mockResolvedValue(null),
      });

      const result = await service.findByPhone('+919999999999');
      expect(result).toBeNull();
    });
  });

  describe('findOrCreate', () => {
    it('should return existing user if found', async () => {
      MockUserModelClass.findOne = jest.fn().mockReturnValue({
        exec: jest.fn().mockResolvedValue(mockUser),
      });

      const result = await service.findOrCreate('+919876543210');
      expect(result).toBe(mockUser);
    });

    it('should create new user if not found', async () => {
      MockUserModelClass.findOne = jest.fn().mockReturnValue({
        exec: jest.fn().mockResolvedValue(null),
      });

      const result = await service.findOrCreate('+919999999999');
      expect(result).toBeDefined();
      expect(result.phone).toBe('+919999999999');
    });
  });

  describe('updateProfile', () => {
    it('should update and return user', async () => {
      const updatedUser = { ...mockUser, name: 'Updated Name' };
      MockUserModelClass.findByIdAndUpdate = jest.fn().mockReturnValue({
        exec: jest.fn().mockResolvedValue(updatedUser),
      });

      const result = await service.updateProfile('507f1f77bcf86cd799439011', {
        name: 'Updated Name',
      });
      expect(result.name).toBe('Updated Name');
      expect(MockUserModelClass.findByIdAndUpdate).toHaveBeenCalledWith(
        '507f1f77bcf86cd799439011',
        { $set: { name: 'Updated Name' } },
        { new: true },
      );
    });

    it('should update only provided fields', async () => {
      MockUserModelClass.findByIdAndUpdate = jest.fn().mockReturnValue({
        exec: jest.fn().mockResolvedValue({ ...mockUser, age: 30 }),
      });

      await service.updateProfile('507f1f77bcf86cd799439011', { age: 30 });
      expect(MockUserModelClass.findByIdAndUpdate).toHaveBeenCalledWith(
        '507f1f77bcf86cd799439011',
        { $set: { age: 30 } },
        { new: true },
      );
    });

    it('should throw NotFoundException if user not found', async () => {
      MockUserModelClass.findByIdAndUpdate = jest.fn().mockReturnValue({
        exec: jest.fn().mockResolvedValue(null),
      });

      await expect(
        service.updateProfile('nonexistent', { name: 'test' }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('updateAshaWorker', () => {
    it('should update asha_worker_phone', async () => {
      const updatedUser = { ...mockUser, asha_worker_phone: '+919111111111' };
      MockUserModelClass.findByIdAndUpdate = jest.fn().mockReturnValue({
        exec: jest.fn().mockResolvedValue(updatedUser),
      });

      const result = await service.updateAshaWorker('507f1f77bcf86cd799439011', {
        asha_worker_phone: '+919111111111',
      });
      expect(result.asha_worker_phone).toBe('+919111111111');
    });

    it('should throw NotFoundException if user not found', async () => {
      MockUserModelClass.findByIdAndUpdate = jest.fn().mockReturnValue({
        exec: jest.fn().mockResolvedValue(null),
      });

      await expect(
        service.updateAshaWorker('nonexistent', { asha_worker_phone: '+919111111111' }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('updateEmergencyContact', () => {
    it('should update emergency_contact_phone', async () => {
      const updatedUser = { ...mockUser, emergency_contact_phone: '+919222222222' };
      MockUserModelClass.findByIdAndUpdate = jest.fn().mockReturnValue({
        exec: jest.fn().mockResolvedValue(updatedUser),
      });

      const result = await service.updateEmergencyContact('507f1f77bcf86cd799439011', {
        emergency_contact_phone: '+919222222222',
      });
      expect(result.emergency_contact_phone).toBe('+919222222222');
    });

    it('should throw NotFoundException if user not found', async () => {
      MockUserModelClass.findByIdAndUpdate = jest.fn().mockReturnValue({
        exec: jest.fn().mockResolvedValue(null),
      });

      await expect(
        service.updateEmergencyContact('nonexistent', {
          emergency_contact_phone: '+919222222222',
        }),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
