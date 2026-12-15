import { IsDateString, IsIn, IsOptional, IsString, IsUUID } from 'class-validator';

export class CreateAttendanceDto {
  // Employees check in for themselves (taken from their login); admins must send it.
  @IsOptional() @IsUUID() employeeId?: string;
  @IsDateString() checkIn!: string;
  @IsOptional() @IsDateString() checkOut?: string;
  @IsIn(['present', 'absent', 'leave', 'remote']) status!: string;
  @IsOptional() @IsString() notes?: string;
}
