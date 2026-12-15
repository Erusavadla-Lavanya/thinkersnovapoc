import { IsDateString, IsIn, IsOptional, IsUUID } from 'class-validator';

export class CreateLeaveDto {
  @IsDateString() startDate!: string;
  @IsDateString() endDate!: string;
  @IsOptional() @IsIn(['annual', 'sick', 'casual']) type?: string;
  /** Admins file leave for an employee of their company; ignored for employees (own record is used). */
  @IsOptional() @IsUUID() employeeId?: string;
}
