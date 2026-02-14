import { IsString, Matches } from 'class-validator';

export class SendOtpDto {
  @IsString()
  @Matches(/^\+91\d{10}$/, { message: 'Phone must be a valid Indian number (+91XXXXXXXXXX)' })
  phone!: string;
}
