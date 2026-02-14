import { Test, TestingModule } from '@nestjs/testing';
import { getConnectionToken } from '@nestjs/mongoose';
import { HealthController } from '../src/health.controller';

describe('HealthController', () => {
  let controller: HealthController;

  const mockConnection = {
    readyState: 1,
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [
        {
          provide: getConnectionToken(),
          useValue: mockConnection,
        },
      ],
    }).compile();

    controller = module.get<HealthController>(HealthController);
  });

  it('should return health status with db connected', () => {
    const result = controller.check();
    expect(result.success).toBe(true);
    expect(result.data.status).toBe('ok');
    expect(typeof result.data.uptime).toBe('number');
    expect(result.data.db).toBe('connected');
  });

  it('should return db disconnected when connection is not ready', () => {
    mockConnection.readyState = 0;
    const result = controller.check();
    expect(result.data.db).toBe('disconnected');
    mockConnection.readyState = 1; // reset
  });
});
