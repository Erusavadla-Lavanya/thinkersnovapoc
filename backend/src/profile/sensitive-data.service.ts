import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { decryptBytes, decryptText, encryptBytes } from '../common/crypto.util';
import { PrismaService } from '../prisma/prisma.service';
import { UploadDocumentDto } from './dto/profile.dto';
import { ProfileService, Viewer } from './profile.service';

const MAX_BYTES = 3 * 1024 * 1024;
const MAX_FILES = 20;
/** The real file type is read from the first bytes, not from the file name. */
const SIGNATURES: [string, string][] = [['application/pdf', '25504446'], ['image/jpeg', 'ffd8ff'], ['image/png', '89504e47']];
const LISTED = { id: true, type: true, name: true, mimeType: true, size: true, createdAt: true } as const;

/** Identity numbers and personal documents. Everything is encrypted, and every look at it is logged. */
@Injectable()
export class SensitiveDataService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly profiles: ProfileService,
  ) {}

  /** The login whose data is meant: the viewer's own, or an employee of the admin's company. */
  async ownerOf(user: Viewer, employeeId?: string): Promise<string> {
    return employeeId ? (await this.profiles.findEmployeeAuth(employeeId)).id : user.id;
  }

  async reveal(user: Viewer, field: 'pan' | 'aadhaar', employeeId?: string) {
    const authId = await this.ownerOf(user, employeeId);
    const profile = await this.prisma.userProfile.findUnique({ where: { authId } });
    const stored = field === 'pan' ? profile?.panEncrypted : profile?.aadhaarEncrypted;
    if (!stored) throw new NotFoundException('This number has not been added');
    await this.log(user, 'IDENTITY_REVEAL', `${field} of login ${authId}`);
    return { value: decryptText(stored) };
  }

  async list(user: Viewer, employeeId?: string) {
    const authId = await this.ownerOf(user, employeeId);
    return this.prisma.employeeDocument.findMany({ where: { authId }, select: LISTED, orderBy: { createdAt: 'desc' } });
  }

  async upload(user: Viewer, dto: UploadDocumentDto) {
    const bytes = Buffer.from(dto.data, 'base64');
    if (bytes.length === 0 || bytes.length > MAX_BYTES) throw new BadRequestException('The file must be smaller than 3 MB');
    const mimeType = SIGNATURES.find(([, start]) => bytes.subarray(0, 4).toString('hex').startsWith(start))?.[0];
    if (!mimeType) throw new BadRequestException('Choose a PDF, JPG or PNG file');
    if ((await this.prisma.employeeDocument.count({ where: { authId: user.id } })) >= MAX_FILES) {
      throw new BadRequestException(`You can store up to ${MAX_FILES} documents`);
    }
    return this.prisma.employeeDocument.create({
      data: {
        authId: user.id,
        tenantId: '', // set by the Prisma extension
        type: dto.type,
        name: dto.name,
        mimeType,
        size: bytes.length,
        data: new Uint8Array(encryptBytes(bytes)),
      },
      select: LISTED,
    });
  }

  async open(user: Viewer, documentId: string, employeeId?: string) {
    const authId = await this.ownerOf(user, employeeId);
    const document = await this.prisma.employeeDocument.findFirst({ where: { id: documentId, authId } });
    if (!document) throw new NotFoundException('Document not found');
    await this.log(user, 'DOCUMENT_OPEN', `${document.type} document ${document.id} of login ${authId}`);
    return { name: document.name, mimeType: document.mimeType, data: decryptBytes(document.data).toString('base64') };
  }

  async remove(user: Viewer, documentId: string) {
    const deleted = await this.prisma.employeeDocument.deleteMany({ where: { id: documentId, authId: user.id } });
    if (deleted.count === 0) throw new NotFoundException('Document not found');
    return { success: true };
  }

  private async log(user: Viewer, action: string, details: string) {
    const viewer = user.signedInAs || user; // a super admin on their own profile acts as the linked employee
    await this.prisma.systemLog.create({ data: { action, details: `${viewer.email} opened ${details}`, userId: viewer.id, tenantId: user.tenantId } });
  }
}
