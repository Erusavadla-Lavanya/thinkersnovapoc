import { IsEmail, IsIn, IsString, MinLength } from 'class-validator';

export class CreateAuthDto {
  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(8)
  password!: string;

  @IsIn(['super_admin', 'tenant_admin', 'employee'])
  role!: string;
}
