import { IsString, Matches } from 'class-validator';

export class UpdateEmergencyContactDto {
  @IsString()
  @Matches(/^\+91\d{10}$/, { message: 'Phone must be a valid Indian number (+91XXXXXXXXXX)' })
  emergency_contact_phone!: string;
}
