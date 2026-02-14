import { IsInt, IsNotEmpty, IsString, Max, Min } from 'class-validator';

export class ScreeningResponseDto {
  @IsInt()
  @Min(1)
  @Max(9)
  question_number!: number;

  @IsInt()
  @Min(0)
  @Max(3)
  score!: number;

  @IsString()
  @IsNotEmpty()
  raw_user_response!: string;

  @IsString()
  @IsNotEmpty()
  ai_question_asked!: string;
}
