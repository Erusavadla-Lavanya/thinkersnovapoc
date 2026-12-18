import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { allowances } from '../leave/leave.rules';
import { PrismaService } from '../prisma/prisma.service';
import { TenantContext } from '../prisma/tenant.context';
import { CreateAnnouncementDto, UpdatePolicyDto } from './dto/workplace.dto';

/** What admins set for employees: announcements, and per company the working hours, leave days and holidays. */
@Injectable()
export class WorkplaceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tenantContext: TenantContext,
  ) {}

  async getPolicy() {
    const company = await this.prisma.company.findUnique({ where: { id: this.tenantId() } });
    if (!company) throw new NotFoundException('Company not found');
    return { workdayEnd: company.workdayEnd, leaveAllowances: allowances(company.leaveAllowances), holidays: company.holidays || [] };
  }

  async updatePolicy(dto: UpdatePolicyDto) {
    await this.prisma.company.update({
      where: { id: this.tenantId() },
      data: {
        workdayEnd: dto.workdayEnd,
        leaveAllowances: dto.leaveAllowances && { ...dto.leaveAllowances },
        holidays: dto.holidays && dto.holidays.map((holiday) => ({ ...holiday })),
      },
    });
    return this.getPolicy();
  }

  /** A company admin writes to their own company; a super admin writes to every active company at once. */
  async createAnnouncement(dto: CreateAnnouncementDto, createdBy: string) {
    const item = { title: dto.title, text: dto.text, tag: dto.tag, createdBy };
    if (this.tenantContext.getTenantId()) {
      await this.prisma.announcement.create({ data: { ...item, tenantId: '' } }); // tenantId is set by the Prisma extension
      return { companies: 1 };
    }
    const companies = await this.prisma.company.findMany({ where: { isActive: true, status: 'active' }, select: { id: true } });
    const createdAt = new Date(); // the same for all copies, so they can be shown and deleted as one
    await this.prisma.announcement.createMany({ data: companies.map(({ id }: { id: string }) => ({ ...item, createdAt, tenantId: id })) });
    return { companies: companies.length };
  }

  async deleteAnnouncement(id: string) {
    // Limited to the admin's company by the Prisma extension.
    const found = await this.prisma.announcement.findFirst({ where: { id } });
    if (!found) throw new NotFoundException('Announcement not found');
    const { title, text, createdBy, createdAt } = found;
    const copies = this.tenantContext.getTenantId() ? { id } : { title, text, createdBy, createdAt };
    await this.prisma.announcement.deleteMany({ where: copies });
    return { success: true };
  }

  private tenantId(): string {
    const tenantId = this.tenantContext.getTenantId();
    if (!tenantId) throw new BadRequestException('No active tenant context found');
    return tenantId;
  }
}
