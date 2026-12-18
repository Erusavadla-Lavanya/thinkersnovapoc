import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize, IsArray, IsBoolean, IsDateString, IsEmail, IsIn, IsInt, IsNumber, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min, MinLength, ValidateNested,
} from 'class-validator';

const PHONE = /^\+?[0-9][0-9 ()-]{6,19}$/;
const PHONE_MESSAGE = { message: '$property must be a valid phone number' };
/** Small JPEG/PNG/WebP data URL; the browser resizes photos before upload. SVG is not allowed. */
const PHOTO = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/;

export class AddressDto {
  @IsString() @MinLength(1) @MaxLength(150) line1!: string;
  @IsOptional() @IsString() @MaxLength(150) line2?: string | null;
  @IsOptional() @IsString() @MaxLength(100) landmark?: string | null;
  @IsString() @MinLength(1) @MaxLength(80) city!: string;
  @IsString() @MinLength(1) @MaxLength(80) state!: string;
  @IsOptional() @IsString() @MaxLength(80) country?: string | null;
  @IsString() @Matches(/^[A-Za-z0-9 -]{3,12}$/, { message: 'postalCode is not valid' }) postalCode!: string;
}

export class EmergencyContactDto {
  @IsString() @MinLength(2) @MaxLength(100) name!: string;
  @IsString() @MinLength(2) @MaxLength(50) relationship!: string;
  @Matches(PHONE, PHONE_MESSAGE) phone!: string;
  @IsOptional() @Matches(PHONE, PHONE_MESSAGE) alternatePhone?: string | null;
  @IsOptional() @IsString() @MaxLength(250) address?: string | null;
}

export class AssetDto {
  @IsString() @MinLength(2) @MaxLength(100) name!: string;
  @IsOptional() @IsString() @MaxLength(60) serial?: string | null;
}

const clean = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.replace(/\s/g, '').toUpperCase() : value);

/** Fields any user may change on their own profile. null clears a value. */
export class UpdateMyProfileDto {
  @IsOptional() @IsString() @MaxLength(100) fullName?: string | null;
  @IsOptional() @IsString() @MaxLength(100) jobTitle?: string | null;
  @IsOptional() @Matches(PHONE, PHONE_MESSAGE) phone?: string | null;
  @IsOptional() @Matches(PHONE, PHONE_MESSAGE) alternatePhone?: string | null;
  @IsOptional() @IsEmail() @MaxLength(150) personalEmail?: string | null;
  @IsOptional() @IsIn(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']) bloodGroup?: string | null;
  @IsOptional() @IsIn(['Single', 'Married', 'Divorced', 'Widowed', 'Prefer not to say']) maritalStatus?: string | null;
  @IsOptional() @IsIn(['XS', 'S', 'M', 'L', 'XL', 'XXL']) tshirtSize?: string | null;
  @IsOptional() @MaxLength(80_000, { message: 'photo is too large' }) @Matches(PHOTO, { message: 'photo must be a JPEG, PNG or WebP image' }) photo?: string | null;
  @IsOptional() @ValidateNested() @Type(() => AddressDto) currentAddress?: AddressDto | null;
  @IsOptional() @ValidateNested() @Type(() => AddressDto) permanentAddress?: AddressDto | null;
  @IsOptional() @IsBoolean() permanentSameAsCurrent?: boolean;
  @IsOptional() @ValidateNested() @Type(() => EmergencyContactDto) primaryContact?: EmergencyContactDto | null;
  @IsOptional() @ValidateNested() @Type(() => EmergencyContactDto) secondaryContact?: EmergencyContactDto | null;
  // Stored encrypted; only masked values are sent back.
  @IsOptional() @Transform(clean) @Matches(/^[A-Z]{5}[0-9]{4}[A-Z]$/, { message: 'PAN must look like ABCDE1234F' }) pan?: string | null;
  @IsOptional() @Transform(clean) @Matches(/^[0-9]{12}$/, { message: 'Aadhaar must have 12 digits' }) aadhaar?: string | null;
}

export class RevealDto {
  @IsIn(['pan', 'aadhaar']) field!: 'pan' | 'aadhaar';
}

export const DOCUMENT_TYPES = ['aadhaar', 'pan', 'education', 'other'];

export class UploadDocumentDto {
  @IsIn(DOCUMENT_TYPES) type!: string;
  @IsString() @MinLength(1) @MaxLength(120) name!: string;
  /** Base64 of a PDF, JPG or PNG up to 3 MB. */
  @IsString() @MaxLength(4_200_000, { message: 'The file must be smaller than 3 MB' }) data!: string;
}

/** Company admin editing an employee: adds the HR-managed fields. */
export class UpdateEmployeeProfileDto extends UpdateMyProfileDto {
  @IsOptional() @IsDateString() dateOfBirth?: string | null;
  @IsOptional() @IsIn(['Female', 'Male', 'Non-binary', 'Prefer not to say']) gender?: string | null;
  @IsOptional() @IsString() @MaxLength(60) nationality?: string | null;
  @IsOptional() @IsIn(['Full-time', 'Part-time', 'Contract', 'Intern']) employmentType?: string | null;
  @IsOptional() @IsIn(['Office', 'Hybrid', 'Remote']) workMode?: string | null;
  @IsOptional() @IsString() @MaxLength(100) officeLocation?: string | null;
  @IsOptional() @IsString() @MaxLength(100) businessUnit?: string | null;
  @IsOptional() @IsString() @MaxLength(30) grade?: string | null;
  @IsOptional() @IsString() @MaxLength(100) team?: string | null;
  @IsOptional() @IsString() @MaxLength(50) costCenter?: string | null;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(365) yearlyLeaveDays?: number | null;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(100) learningProgress?: number | null;
  @IsOptional() @Type(() => Number) @IsNumber({ maxDecimalPlaces: 1 }) @Min(0) @Max(5) performanceScore?: number | null;
  @IsOptional() @IsArray() @ArrayMaxSize(30) @ValidateNested({ each: true }) @Type(() => AssetDto) assets?: AssetDto[] | null;
  @IsOptional() @IsUUID() managerId?: string | null;
  // Stored on the Employee record
  @IsOptional() @IsString() @MaxLength(100) department?: string | null;
  @IsOptional() @IsString() @MaxLength(100) designation?: string | null;
  @IsOptional() @IsDateString() joinedAt?: string;
}
