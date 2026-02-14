import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { DataDeletionService } from './data-deletion.service';
import { DataDeletionController } from './data-deletion.controller';
import { UsersModule } from '../users/users.module';
import { ConsentModule } from '../consent/consent.module';
import {
  AnonymizedSafetyRecordEntity,
  AnonymizedSafetyRecordSchema,
} from './schemas/anonymized-safety-record.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: AnonymizedSafetyRecordEntity.name, schema: AnonymizedSafetyRecordSchema },
    ]),
    UsersModule,
    ConsentModule,
  ],
  controllers: [DataDeletionController],
  providers: [DataDeletionService],
})
export class DataDeletionModule {}
