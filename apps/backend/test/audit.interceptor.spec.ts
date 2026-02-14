import { AuditInterceptor } from '../src/audit/audit.interceptor';
import { AuditService } from '../src/audit/audit.service';
import { of } from 'rxjs';
import type { ExecutionContext, CallHandler } from '@nestjs/common';

describe('AuditInterceptor', () => {
  let interceptor: AuditInterceptor;
  let mockAuditService: { log: jest.Mock };
  let mockCallHandler: CallHandler;

  beforeEach(() => {
    mockAuditService = {
      log: jest.fn().mockResolvedValue(undefined),
    };

    interceptor = new AuditInterceptor(mockAuditService as unknown as AuditService);

    mockCallHandler = {
      handle: jest.fn().mockReturnValue(of({ success: true })),
    };
  });

  function createMockContext(
    method: string,
    path: string,
    user?: { sub: string },
  ): ExecutionContext {
    return {
      switchToHttp: () => ({
        getRequest: () => ({
          method,
          path,
          ip: '127.0.0.1',
          headers: { 'user-agent': 'test-agent' },
          user,
        }),
        getResponse: () => ({}),
      }),
      getHandler: () => ({}),
      getClass: () => ({}),
    } as unknown as ExecutionContext;
  }

  it('should skip /health endpoint', (done) => {
    const context = createMockContext('GET', '/health');

    interceptor.intercept(context, mockCallHandler).subscribe({
      complete: () => {
        expect(mockAuditService.log).not.toHaveBeenCalled();
        done();
      },
    });
  });

  it('should map GET to READ action', (done) => {
    const context = createMockContext('GET', '/users/123', { sub: 'user-1' });

    interceptor.intercept(context, mockCallHandler).subscribe({
      complete: () => {
        expect(mockAuditService.log).toHaveBeenCalledWith(
          expect.objectContaining({ action: 'READ' }),
        );
        done();
      },
    });
  });

  it('should map POST to CREATE action', (done) => {
    const context = createMockContext('POST', '/screenings', { sub: 'user-1' });

    interceptor.intercept(context, mockCallHandler).subscribe({
      complete: () => {
        expect(mockAuditService.log).toHaveBeenCalledWith(
          expect.objectContaining({ action: 'CREATE' }),
        );
        done();
      },
    });
  });

  it('should map PUT to UPDATE action', (done) => {
    const context = createMockContext('PUT', '/consent', { sub: 'user-1' });

    interceptor.intercept(context, mockCallHandler).subscribe({
      complete: () => {
        expect(mockAuditService.log).toHaveBeenCalledWith(
          expect.objectContaining({ action: 'UPDATE' }),
        );
        done();
      },
    });
  });

  it('should map DELETE to DELETE action', (done) => {
    const context = createMockContext('DELETE', '/users/me/data', { sub: 'user-1' });

    interceptor.intercept(context, mockCallHandler).subscribe({
      complete: () => {
        expect(mockAuditService.log).toHaveBeenCalledWith(
          expect.objectContaining({ action: 'DELETE' }),
        );
        done();
      },
    });
  });

  describe('resource resolution', () => {
    it('should resolve /auth paths to auth resource', (done) => {
      const context = createMockContext('POST', '/auth/login', { sub: 'user-1' });

      interceptor.intercept(context, mockCallHandler).subscribe({
        complete: () => {
          expect(mockAuditService.log).toHaveBeenCalledWith(
            expect.objectContaining({ resource: 'auth' }),
          );
          done();
        },
      });
    });

    it('should resolve /consent paths to consent resource', (done) => {
      const context = createMockContext('GET', '/consent', { sub: 'user-1' });

      interceptor.intercept(context, mockCallHandler).subscribe({
        complete: () => {
          expect(mockAuditService.log).toHaveBeenCalledWith(
            expect.objectContaining({ resource: 'consent' }),
          );
          done();
        },
      });
    });

    it('should resolve /screenings paths to screening resource', (done) => {
      const context = createMockContext('POST', '/screenings', { sub: 'user-1' });

      interceptor.intercept(context, mockCallHandler).subscribe({
        complete: () => {
          expect(mockAuditService.log).toHaveBeenCalledWith(
            expect.objectContaining({ resource: 'screening' }),
          );
          done();
        },
      });
    });

    it('should resolve /users paths to user resource', (done) => {
      const context = createMockContext('GET', '/users/me', { sub: 'user-1' });

      interceptor.intercept(context, mockCallHandler).subscribe({
        complete: () => {
          expect(mockAuditService.log).toHaveBeenCalledWith(
            expect.objectContaining({ resource: 'user' }),
          );
          done();
        },
      });
    });

    it('should default to user resource for unknown paths', (done) => {
      const context = createMockContext('GET', '/unknown', { sub: 'user-1' });

      interceptor.intercept(context, mockCallHandler).subscribe({
        complete: () => {
          expect(mockAuditService.log).toHaveBeenCalledWith(
            expect.objectContaining({ resource: 'user' }),
          );
          done();
        },
      });
    });
  });

  it('should use anonymous when no user on request', (done) => {
    const context = createMockContext('GET', '/users');

    interceptor.intercept(context, mockCallHandler).subscribe({
      complete: () => {
        expect(mockAuditService.log).toHaveBeenCalledWith(
          expect.objectContaining({ user_id: 'anonymous' }),
        );
        done();
      },
    });
  });

  it('should extract user_id from authenticated request', (done) => {
    const context = createMockContext('GET', '/users/me', { sub: 'user-42' });

    interceptor.intercept(context, mockCallHandler).subscribe({
      complete: () => {
        expect(mockAuditService.log).toHaveBeenCalledWith(
          expect.objectContaining({ user_id: 'user-42' }),
        );
        done();
      },
    });
  });
});
