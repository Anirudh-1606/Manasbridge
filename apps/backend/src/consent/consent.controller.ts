import { Controller, Get, Put, Body, Req } from '@nestjs/common';
import type { Request } from 'express';
import type { ConsentStatus } from '@manasbridge/shared';
import { ConsentService } from './consent.service';
import { UpdateConsentDto } from './dto/update-consent.dto';

interface AuthenticatedRequest extends Request {
  user: { sub: string };
}

@Controller('consent')
export class ConsentController {
  constructor(private readonly consentService: ConsentService) {}

  @Get()
  async getConsent(@Req() req: AuthenticatedRequest): Promise<ConsentStatus> {
    return this.consentService.getConsentStatus(req.user.sub);
  }

  @Put()
  async updateConsent(
    @Body() dto: UpdateConsentDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ConsentStatus> {
    await this.consentService.updateConsent(
      req.user.sub,
      dto.scope,
      dto.granted,
      req.ip ?? '',
    );
    return this.consentService.getConsentStatus(req.user.sub);
  }
}
