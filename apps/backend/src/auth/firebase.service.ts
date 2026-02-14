import { Injectable, OnModuleInit, UnauthorizedException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as admin from 'firebase-admin';
import type { AppConfig } from '../config/configuration';

export interface DecodedFirebaseToken {
  uid: string;
  phone_number: string;
}

@Injectable()
export class FirebaseService implements OnModuleInit {
  private readonly logger = new Logger(FirebaseService.name);
  private app!: admin.app.App;

  constructor(private readonly configService: ConfigService<AppConfig, true>) {}

  onModuleInit(): void {
    const projectId = this.configService.get('firebase.projectId', { infer: true });
    const clientEmail = this.configService.get('firebase.clientEmail', { infer: true });
    const privateKey = this.configService.get('firebase.privateKey', { infer: true });

    if (!projectId || !clientEmail || !privateKey) {
      this.logger.warn('Firebase credentials not configured — auth will not work');
      return;
    }

    this.app = admin.initializeApp({
      credential: admin.credential.cert({
        projectId,
        clientEmail,
        privateKey,
      }),
    });
  }

  async verifyIdToken(idToken: string): Promise<DecodedFirebaseToken> {
    if (!this.app) {
      throw new UnauthorizedException('Firebase not configured');
    }

    try {
      const decoded = await this.app.auth().verifyIdToken(idToken);
      const phoneNumber = decoded.phone_number;

      if (!phoneNumber) {
        throw new UnauthorizedException('Token does not contain a phone number');
      }

      return {
        uid: decoded.uid,
        phone_number: phoneNumber,
      };
    } catch (error: unknown) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }

      const message = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Firebase token verification failed: ${message}`);
      throw new UnauthorizedException('Invalid or expired Firebase token');
    }
  }
}
