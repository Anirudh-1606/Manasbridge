import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { UnauthorizedException } from '@nestjs/common';
import { AuthService } from '../src/auth/auth.service';
import { FirebaseService } from '../src/auth/firebase.service';
import { UsersService } from '../src/users/users.service';

describe('AuthService', () => {
  let authService: AuthService;
  let firebaseService: FirebaseService;
  let usersService: UsersService;
  let jwtService: JwtService;

  const mockUser = {
    _id: { toString: () => '507f1f77bcf86cd799439011' },
    phone: '+919876543210',
    name: '',
    age: 0,
    gender: 'other',
    language: 'en',
    district: '',
    state: '',
    abha_id: null,
    asha_worker_phone: null,
    emergency_contact_phone: null,
    created_at: new Date(),
    last_screening_at: null,
    consent_given_at: new Date(),
  };

  const mockConfigService = {
    get: jest.fn((key: string) => {
      const config: Record<string, string> = {
        'jwt.secret': 'test-secret',
        'jwt.expiresIn': '7d',
        'jwt.refreshExpiresIn': '30d',
      };
      return config[key];
    }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: FirebaseService,
          useValue: {
            verifyIdToken: jest.fn(),
          },
        },
        {
          provide: UsersService,
          useValue: {
            findOrCreate: jest.fn(),
            findById: jest.fn(),
          },
        },
        {
          provide: JwtService,
          useValue: {
            sign: jest.fn().mockReturnValue('mock-token'),
            verify: jest.fn(),
          },
        },
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
      ],
    }).compile();

    authService = module.get<AuthService>(AuthService);
    firebaseService = module.get<FirebaseService>(FirebaseService);
    usersService = module.get<UsersService>(UsersService);
    jwtService = module.get<JwtService>(JwtService);
  });

  describe('verifyOtpAndLogin', () => {
    it('should verify Firebase token, find/create user, and return tokens', async () => {
      jest.spyOn(firebaseService, 'verifyIdToken').mockResolvedValue({
        uid: 'firebase-uid',
        phone_number: '+919876543210',
      });
      jest.spyOn(usersService, 'findOrCreate').mockResolvedValue(mockUser as never);

      const result = await authService.verifyOtpAndLogin('valid-firebase-token');

      expect(firebaseService.verifyIdToken).toHaveBeenCalledWith('valid-firebase-token');
      expect(usersService.findOrCreate).toHaveBeenCalledWith('+919876543210');
      expect(result.user).toBe(mockUser);
      expect(result.accessToken).toBe('mock-token');
      expect(result.refreshToken).toBe('mock-token');
    });

    it('should throw UnauthorizedException for invalid Firebase token', async () => {
      jest.spyOn(firebaseService, 'verifyIdToken').mockRejectedValue(
        new UnauthorizedException('Invalid or expired Firebase token'),
      );

      await expect(authService.verifyOtpAndLogin('invalid-token')).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should create new user on first login', async () => {
      jest.spyOn(firebaseService, 'verifyIdToken').mockResolvedValue({
        uid: 'firebase-uid-new',
        phone_number: '+919999999999',
      });
      jest.spyOn(usersService, 'findOrCreate').mockResolvedValue(mockUser as never);

      await authService.verifyOtpAndLogin('new-user-token');

      expect(usersService.findOrCreate).toHaveBeenCalledWith('+919999999999');
    });
  });

  describe('refreshToken', () => {
    it('should issue new access token for valid refresh token', async () => {
      jest.spyOn(jwtService, 'verify').mockReturnValue({
        sub: '507f1f77bcf86cd799439011',
        phone: '+919876543210',
      } as never);
      jest.spyOn(usersService, 'findById').mockResolvedValue(mockUser as never);

      const result = await authService.refreshToken('valid-refresh-token');

      expect(jwtService.verify).toHaveBeenCalledWith('valid-refresh-token', {
        secret: 'test-secret',
      });
      expect(result.accessToken).toBe('mock-token');
    });

    it('should throw UnauthorizedException for invalid refresh token', async () => {
      jest.spyOn(jwtService, 'verify').mockImplementation(() => {
        throw new Error('jwt expired');
      });

      await expect(authService.refreshToken('expired-token')).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should throw UnauthorizedException if user no longer exists', async () => {
      jest.spyOn(jwtService, 'verify').mockReturnValue({
        sub: 'deleted-user-id',
        phone: '+919876543210',
      } as never);
      jest.spyOn(usersService, 'findById').mockRejectedValue(
        new Error('User not found'),
      );

      await expect(authService.refreshToken('valid-token')).rejects.toThrow();
    });
  });
});
