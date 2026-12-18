import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsIn, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min, MinLength, ValidateNested } from 'class-validator';

export const ANNOUNCEMENT_TAGS = ['Performance', 'Policy', 'Event', 'General'];

export class AllowancesDto {
  @IsInt() @Min(0) @Max(365) casual!: number;
  @IsInt() @Min(0) @Max(365) sick!: number;
  @IsInt() @Min(0) @Max(365) annual!: number;
  @IsInt() @Min(0) @Max(365) optional!: number;
}

export class HolidayDto {
  @IsString() @MinLength(2) @MaxLength(60) name!: string;
  @Matches(/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/, { message: 'date must be a day such as 2027-01-26' }) date!: string;
}

export class UpdatePolicyDto {
  @IsOptional() @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, { message: 'workdayEnd must be a time such as 18:00' }) workdayEnd?: string;
  @IsOptional() @ValidateNested() @Type(() => AllowancesDto) leaveAllowances?: AllowancesDto;
  @IsOptional() @IsArray() @ArrayMaxSize(60) @ValidateNested({ each: true }) @Type(() => HolidayDto) holidays?: HolidayDto[];
}

export class CreateAnnouncementDto {
  @IsString() @MinLength(3) @MaxLength(100) title!: string;
  @IsString() @MinLength(3) @MaxLength(500) text!: string;
  @IsIn(ANNOUNCEMENT_TAGS) tag!: string;
}
