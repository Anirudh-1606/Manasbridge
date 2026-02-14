import { IsString, Matches } from 'class-validator';

export class UpdateAshaWorkerDto {
  @IsString()
  @Matches(/^\+91\d{10}$/, { message: 'Phone must be a valid Indian number (+91XXXXXXXXXX)' })
  asha_worker_phone!: string;
}
