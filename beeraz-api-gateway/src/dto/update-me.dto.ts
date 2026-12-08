import { IsString, MaxLength } from 'class-validator';

export class UpdateMeDto {
  @IsString()
  @MaxLength(100)
  name!: string;
}
