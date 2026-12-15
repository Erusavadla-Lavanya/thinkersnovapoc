import { IsEmail, IsNumber, IsOptional, IsString, Min, MinLength } from 'class-validator';

export class CreateEmployeeDto {
  @IsString() @MinLength(2) employeeCode!: string;
  @IsString() firstName!: string;
  @IsString() lastName!: string;
  @IsEmail() email!: string;
  @IsOptional() @IsString() department?: string;
  @IsOptional() @IsString() designation?: string;
  @IsOptional() @IsNumber() @Min(0) monthlySalary?: number;
  @IsOptional() @IsNumber() @Min(0) monthlyDeductions?: number;
  @IsOptional() @IsString() @MinLength(8) password?: string;
}
