import { WorkplaceService } from './workplace.service';

const item = { title: 'Offsite', text: 'Register now', tag: 'Event' };
const make = (tenantId: string | null) => {
  const prisma: any = {
    company: { findMany: jest.fn().mockResolvedValue([{ id: 't1' }, { id: 't2' }]) },
    announcement: { create: jest.fn(), createMany: jest.fn(), deleteMany: jest.fn(), findFirst: jest.fn().mockResolvedValue({ id: 'a1', ...item, createdBy: 'x', createdAt: new Date(0) }) },
  };
  return { prisma, service: new WorkplaceService(prisma, { getTenantId: () => tenantId } as any) };
};

describe('WorkplaceService announcements', () => {
  it('stays in the company of a company admin', async () => {
    const { prisma, service } = make('t1');
    await service.createAnnouncement(item, 'x');
    expect(prisma.announcement.create.mock.calls[0][0].data.tenantId).toBe('');
    await service.deleteAnnouncement('a1');
    expect(prisma.announcement.deleteMany).toHaveBeenCalledWith({ where: { id: 'a1' } });
  });

  it('reaches every active company for a super admin, and is deleted as one', async () => {
    const { prisma, service } = make(null);
    expect(await service.createAnnouncement(item, 'x')).toEqual({ companies: 2 });
    expect(prisma.announcement.createMany.mock.calls[0][0].data.map((r: any) => r.tenantId)).toEqual(['t1', 't2']);
    await service.deleteAnnouncement('a1');
    expect(prisma.announcement.deleteMany.mock.calls[0][0].where).not.toHaveProperty('id');
  });
});
