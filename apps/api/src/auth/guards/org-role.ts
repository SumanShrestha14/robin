import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { Reflector } from '@nestjs/core';
import { and, eq, isNull } from 'drizzle-orm';
import { DrizzleService } from 'src/db/drizzle.service';
import { organizations, orgMembers } from 'src/db/schema';
import { ORG_ROLE_KEY } from '../decorator/require-org-role.decorator';
import { ORG_ROLES } from '@robin/constants';
import type { OrgRole, JwtPayload } from '@robin/types';
import { Request } from 'express';

interface AuthenticatedRequest extends Request {
  user: JwtPayload;
  memberRole?: string;
}

@Injectable()
export class OrgRoleGuard implements CanActivate {
  constructor(
    private drizzle: DrizzleService,
    private reflector: Reflector,
  ) {}
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredRole = this.reflector.get<OrgRole>(
      ORG_ROLES,
      context.getHandler(),
    );
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const user = request.user;
    const orgSlug = request.params['slug'] as string;

    const [member] = await this.drizzle.db
      .select({
        role: orgMembers.role,
      })
      .from(orgMembers)
      .innerJoin(organizations, eq(orgMembers.orgId, organizations.id))
      .where(
        and(
          eq(organizations.slug, orgSlug),
          eq(orgMembers.userId, user.sub),
          isNull(orgMembers.removedAt)
        )
      )
      .limit(1);
    if (!member) throw new NotFoundException('Organization not found');
    if (requiredRole && member.role != requiredRole) {
      throw new ForbiddenException('Insufficient Permissions');
    }
    request.memberRole = member.role;
    return true;
  }
}
