import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { UsersController } from '../src/users/users.controller';
import { UsersService } from '../src/users/users.service';

describe('UsersController', () => {
  let controller: UsersController;
  let usersService: UsersService;

  const mockUser = {
    _id: { toString: () => '507f1f77bcf86cd799439011' },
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
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [
        {
          provide: UsersService,
          useValue: {
            findById: jest.fn(),
            updateProfile: jest.fn(),
            updateAshaWorker: jest.fn(),
            updateEmergencyContact: jest.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get<UsersController>(UsersController);
    usersService = module.get<UsersService>(UsersService);
  });

  describe('GET /users/me', () => {
    it('should return the current user profile', async () => {
      jest.spyOn(usersService, 'findById').mockResolvedValue(mockUser as never);

      const result = await controller.getProfile(mockUser as never);

      expect(result).toBe(mockUser);
      expect(usersService.findById).toHaveBeenCalledWith('507f1f77bcf86cd799439011');
    });
  });

  describe('PUT /users/me', () => {
    it('should update and return the user profile', async () => {
      const updatedUser = { ...mockUser, name: 'Updated Name', age: 30 };
      jest.spyOn(usersService, 'updateProfile').mockResolvedValue(updatedUser as never);

      const result = await controller.updateProfile(mockUser as never, {
        name: 'Updated Name',
        age: 30,
      });

      expect(result.name).toBe('Updated Name');
      expect(result.age).toBe(30);
      expect(usersService.updateProfile).toHaveBeenCalledWith(
        '507f1f77bcf86cd799439011',
        { name: 'Updated Name', age: 30 },
      );
    });

    it('should update only provided fields (partial update)', async () => {
      const updatedUser = { ...mockUser, language: 'hi' };
      jest.spyOn(usersService, 'updateProfile').mockResolvedValue(updatedUser as never);

      const result = await controller.updateProfile(mockUser as never, { language: 'hi' });

      expect(result.language).toBe('hi');
      expect(usersService.updateProfile).toHaveBeenCalledWith(
        '507f1f77bcf86cd799439011',
        { language: 'hi' },
      );
    });
  });

  describe('PUT /users/me/asha-worker', () => {
    it('should update the ASHA worker phone', async () => {
      const updatedUser = { ...mockUser, asha_worker_phone: '+919111111111' };
      jest.spyOn(usersService, 'updateAshaWorker').mockResolvedValue(updatedUser as never);

      const result = await controller.updateAshaWorker(mockUser as never, {
        asha_worker_phone: '+919111111111',
      });

      expect(result.asha_worker_phone).toBe('+919111111111');
    });
  });

  describe('PUT /users/me/emergency-contact', () => {
    it('should update the emergency contact phone', async () => {
      const updatedUser = { ...mockUser, emergency_contact_phone: '+919222222222' };
      jest.spyOn(usersService, 'updateEmergencyContact').mockResolvedValue(
        updatedUser as never,
      );

      const result = await controller.updateEmergencyContact(mockUser as never, {
        emergency_contact_phone: '+919222222222',
      });

      expect(result.emergency_contact_phone).toBe('+919222222222');
    });
  });

  describe('error handling', () => {
    it('should propagate NotFoundException from service', async () => {
      jest.spyOn(usersService, 'findById').mockRejectedValue(
        new NotFoundException('User not found'),
      );

      await expect(controller.getProfile(mockUser as never)).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
