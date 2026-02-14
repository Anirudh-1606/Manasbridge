import { Test, TestingModule } from '@nestjs/testing';
import { HealthController } from '../src/health.controller';

describe('HealthController', () => {
  let controller: HealthController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [HealthController],
    }).compile();

    controller = module.get<HealthController>(HealthController);
  });

  it('should return health status', () => {
    const result = controller.check();
    expect(result.success).toBe(true);
    expect(result.data?.status).toBe('ok');
    expect(typeof result.data?.uptime).toBe('number');
  });
});
