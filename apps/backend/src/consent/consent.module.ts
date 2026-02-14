import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ConsentService } from './consent.service';
import { ConsentController } from './consent.controller';
import { ConsentEntity, ConsentSchema } from './schemas/consent.schema';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: ConsentEntity.name, schema: ConsentSchema }]),
  ],
  controllers: [ConsentController],
  providers: [ConsentService],
  exports: [ConsentService],
})
export class ConsentModule {}
