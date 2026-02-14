import { Test, TestingModule } from '@nestjs/testing';
import { UnauthorizedException } from '@nestjs/common';
import { AuthController } from '../src/auth/auth.controller';
import { AuthService } from '../src/auth/auth.service';

describe('AuthController', () => {
  let controller: AuthController;
  let authService: AuthService;

  const mockUser = {
    _id: '507f1f77bcf86cd799439011',
    phone: '+919876543210',
    name: '',
    age: 0,
    gender: 'other',
    language: 'en',
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        {
          provide: AuthService,
          useValue: {
            verifyOtpAndLogin: jest.fn(),
            refreshToken: jest.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get<AuthController>(AuthController);
    authService = module.get<AuthService>(AuthService);
  });

  describe('POST /auth/send-otp', () => {
    it('should return confirmation for valid phone', async () => {
      const result = await controller.sendOtp({ phone: '+919876543210' });
      expect(result.phone).toBe('+919876543210');
      expect(result.message).toBeDefined();
    });
  });

  describe('POST /auth/verify-otp', () => {
    it('should return user and tokens for valid Firebase token', async () => {
      jest.spyOn(authService, 'verifyOtpAndLogin').mockResolvedValue({
        user: mockUser as never,
        accessToken: 'access-token',
        refreshToken: 'refresh-token',
      });

      const result = await controller.verifyOtp({ firebaseIdToken: 'valid-firebase-token' });

      expect(result.user).toBe(mockUser);
      expect(result.accessToken).toBe('access-token');
      expect(result.refreshToken).toBe('refresh-token');
      expect(authService.verifyOtpAndLogin).toHaveBeenCalledWith('valid-firebase-token');
    });

    it('should propagate UnauthorizedException for invalid Firebase token', async () => {
      jest.spyOn(authService, 'verifyOtpAndLogin').mockRejectedValue(
        new UnauthorizedException('Invalid or expired Firebase token'),
      );

      await expect(
        controller.verifyOtp({ firebaseIdToken: 'invalid-token' }),
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('POST /auth/refresh', () => {
    it('should return new access token for valid refresh token', async () => {
      jest.spyOn(authService, 'refreshToken').mockResolvedValue({
        accessToken: 'new-access-token',
      });

      const result = await controller.refresh({ refreshToken: 'valid-refresh-token' });

      expect(result.accessToken).toBe('new-access-token');
      expect(authService.refreshToken).toHaveBeenCalledWith('valid-refresh-token');
    });

    it('should propagate UnauthorizedException for invalid refresh token', async () => {
      jest.spyOn(authService, 'refreshToken').mockRejectedValue(
        new UnauthorizedException('Invalid or expired refresh token'),
      );

      await expect(
        controller.refresh({ refreshToken: 'expired-token' }),
      ).rejects.toThrow(UnauthorizedException);
    });
  });
});
