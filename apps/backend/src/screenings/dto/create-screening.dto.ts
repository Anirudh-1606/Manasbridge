import { IsArray, IsBoolean, IsIn, IsInt, Min, Max, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { ScreeningResponseDto } from './screening-response.dto';

export class CreateScreeningDto {
  @IsIn(['PHQ9', 'GAD7'])
  screening_type!: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ScreeningResponseDto)
  responses!: ScreeningResponseDto[];

  @IsInt()
  @Min(0)
  @Max(27)
  total_score!: number;

  @IsIn(['minimal', 'mild', 'moderate', 'moderately_severe', 'severe'])
  severity!: string;

  @IsBoolean()
  safety_flag!: boolean;

  @IsIn(['self_care', 'tele_manas', 'urgent_referral', 'emergency'])
  recommended_action!: string;

  @IsIn(['te', 'hi', 'ta', 'en'])
  language!: string;

  @IsInt()
  @Min(0)
  session_duration_seconds!: number;
}
