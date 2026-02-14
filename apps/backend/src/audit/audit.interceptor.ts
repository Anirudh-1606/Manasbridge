import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable, tap } from 'rxjs';
import type { Request } from 'express';
import type { AuditAction, AuditResource } from '@manasbridge/shared';
import { AuditService } from './audit.service';

interface AuthenticatedRequest extends Request {
  user?: { sub?: string };
}

const METHOD_ACTION_MAP: Record<string, AuditAction> = {
  GET: 'READ',
  POST: 'CREATE',
  PUT: 'UPDATE',
  PATCH: 'UPDATE',
  DELETE: 'DELETE',
};

const RESOURCE_PATTERNS: Array<[RegExp, AuditResource]> = [
  [/\/auth/, 'auth'],
  [/\/consent/, 'consent'],
  [/\/screenings/, 'screening'],
  [/\/referrals/, 'referral'],
  [/\/alerts/, 'alert'],
  [/\/users/, 'user'],
];

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(private readonly auditService: AuditService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const { method, path, ip } = request;

    if (path === '/health') {
      return next.handle();
    }

    const action = METHOD_ACTION_MAP[method];
    if (!action) {
      return next.handle();
    }

    const resource = this.resolveResource(path);
    const userId = request.user?.sub ?? 'anonymous';
    const userAgent = (request.headers['user-agent'] as string) ?? '';

    return next.handle().pipe(
      tap(() => {
        void this.auditService.log({
          user_id: userId,
          action,
          resource,
          ip_address: ip ?? '',
          user_agent: userAgent,
        });
      }),
    );
  }

  private resolveResource(path: string): AuditResource {
    for (const [pattern, resource] of RESOURCE_PATTERNS) {
      if (pattern.test(path)) {
        return resource;
      }
    }
    return 'user';
  }
}
