import { IsString, IsUUID, MaxLength } from 'class-validator';

export class UpdateUserDto {
  @IsUUID()
  id!: string;

  @IsString()
  @MaxLength(100)
  name!: string;
}
