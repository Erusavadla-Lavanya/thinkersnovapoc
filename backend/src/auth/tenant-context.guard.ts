import { CanActivate, ExecutionContext, Injectable, NotFoundException, UnauthorizedException, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PrismaService } from '../prisma/prisma.service';
import { TenantContext } from '../prisma/tenant.context';
import { AuthService } from './auth.service';
import { IS_PUBLIC_KEY } from './public.decorator';
import { ROLES_KEY } from './roles.decorator';
import { PERMISSIONS_KEY } from './permissions.decorator';

@Injectable()
export class TenantContextGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
    private readonly tenantContext: TenantContext,
    private readonly authService: AuthService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    const request = context.switchToHttp().getRequest();
    const claims = request.cognitoClaims;

    if (!claims) {
      if (isPublic) {
        return true;
      }
      throw new UnauthorizedException('Authentication token missing');
    }

    const sub: string | undefined = claims.sub;
    const email: string = (claims.email || '').toLowerCase().trim();

    let authUser: any = null;
    if (sub) {
      authUser = await this.prisma.auth.findUnique({
        where: { cognitoSub: sub },
        include: { company: true },
      });
    }
    if (!authUser && email) {
      authUser = await this.prisma.auth.findUnique({
        where: { email },
        include: { company: true },
      });
    }

    if (!authUser) {
      if (isPublic) {
        return true;
      }
      throw new UnauthorizedException('User is not provisioned in the application database');
    }

    if (authUser.company && !authUser.company.isActive) {
      if (!isPublic) {
        throw new UnauthorizedException('Organization is inactive or suspended');
      }
      return true;
    }

    // Own dashboard of a super admin (?self=1): continue as the linked employee, with only that employee's access.
    let signedInAs: { id: string; email: string } | undefined;
    if (!isPublic && authUser.role === 'super_admin' && request.query?.self === '1') {
      signedInAs = { id: authUser.id, email: authUser.email };
      authUser = await this.findLinkedEmployee(authUser.employeeId);
    }

    const permissions = this.authService.getPermissions(authUser.role);
    request.user = {
      id: authUser.id,
      sub: authUser.id,
      cognitoSub: authUser.cognitoSub,
      email: authUser.email,
      role: authUser.role,
      tenantId: authUser.tenantId,
      permissions,
      signedInAs,
    };

    // Inject tenantId into AsyncLocalStorage context for Prisma tenant isolation
    this.tenantContext.setTenantId(authUser.tenantId);

    if (isPublic) {
      return true;
    }

    // 1. Role-based check
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (requiredRoles && requiredRoles.length > 0) {
      if (!requiredRoles.includes(authUser.role)) {
        throw new ForbiddenException(`User role '${authUser.role}' does not have access to this resource`);
      }
    }

    // 2. Permission-based check
    const requiredPermissions = this.reflector.getAllAndOverride<string[]>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (requiredPermissions && requiredPermissions.length > 0) {
      const hasPermission = requiredPermissions.every((p) => permissions.includes(p));
      if (!hasPermission) {
        throw new ForbiddenException('User lacks required granular permissions');
      }
    }

    return true;
  }

  /** Never falls back to the super admin's own access: without a tenant, queries would return every company's rows. */
  private async findLinkedEmployee(employeeId: string | null) {
    const employee = employeeId && (await this.prisma.employee.findUnique({ where: { id: employeeId }, select: { email: true } }));
    const login = employee && (await this.prisma.auth.findUnique({ where: { email: employee.email }, include: { company: true } }));
    if (!login || login.role !== 'employee' || !login.tenantId) {
      throw new NotFoundException('No employee record is linked to this account');
    }
    if (!login.company?.isActive) throw new ForbiddenException('The company of the linked employee is inactive or suspended');
    return login;
  }
}
