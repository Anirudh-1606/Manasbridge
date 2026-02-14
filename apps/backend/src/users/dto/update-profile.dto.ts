import { IsString, IsInt, IsIn, IsOptional, Min, Max } from 'class-validator';
import type { Gender, Language } from '@manasbridge/shared';

export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(120)
  age?: number;

  @IsOptional()
  @IsIn(['male', 'female', 'other'])
  gender?: Gender;

  @IsOptional()
  @IsIn(['te', 'hi', 'ta', 'en'])
  language?: Language;

  @IsOptional()
  @IsString()
  district?: string;

  @IsOptional()
  @IsString()
  state?: string;
}
