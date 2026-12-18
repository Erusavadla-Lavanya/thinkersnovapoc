import { IsDateString, IsIn, IsOptional, IsUUID } from 'class-validator';
import { LEAVE_TYPES } from '../leave.rules';

export class CreateLeaveDto {
  @IsDateString() startDate!: string;
  @IsDateString() endDate!: string;
  @IsOptional() @IsIn(LEAVE_TYPES) type?: string;
  /** Admins file leave for an employee of their company; ignored for employees (own record is used). */
  @IsOptional() @IsUUID() employeeId?: string;
}
