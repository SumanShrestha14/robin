import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { INVITE_EXPIRES_IN } from '@robin/constants';
import { and, eq, isNull } from 'drizzle-orm';
import { Resend } from 'resend';
import { DrizzleService } from 'src/db/drizzle.service';
import { organizations, orgMembers, users } from 'src/db/schema';

interface InvitePayload {
  email: string;
  orgId: string;
  orgName: string;
}

@Injectable()
export class InviteService {
  private resend: Resend;
  constructor(
    private drizzle: DrizzleService,
    private jwtService: JwtService,
    private configService: ConfigService,
  ) {
    this.resend = new Resend(this.configService.get('RESEND_API_KEY'));
  }

  async sendInvite(orgSlug: string, email: string) {
    const [org] = await this.drizzle.db
      .select()
      .from(organizations)
      .where(eq(organizations.slug, orgSlug))
      .limit(1);
    if (!org) {
      throw new BadRequestException('Organization not found');
    }
    const existingUser = await this.drizzle.db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);
    if (existingUser.length > 0) {
      const existingMember = await this.drizzle.db
        .select()
        .from(orgMembers)
        .where(
          and(
            eq(orgMembers.userId, org.id),
            eq(orgMembers.userId, existingUser[0].id),
            isNull(orgMembers.removedAt),
          ),
        )
        .limit(1);
      if (existingMember.length > 0) {
        throw new BadRequestException(
          'User is already a memeber of this organization',
        );
      }
    }

    const token = this.jwtService.sign(
      { email, orgId: org.id, orgName: org.name } satisfies InvitePayload,
      {
        secret: this.configService.get('INVITE_SECRET'),
        expiresIn: Number(INVITE_EXPIRES_IN), // TODO:
      },
    );

    const inviteUrl = `${this.configService.get('API_URL')}/auth/invite/accept?token=${token}`;
    await this.resend.emails.send({
      from: 'Robin <noreply@robin.com>',
      to: email,
      subject: `You've been invited to join ${org.name} on Robin`,
      html: `
              <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
                <h2>You're invited to join ${org.name}</h2>
                <p>Someone has invited you to collaborate on Supavolt.</p>
                <a
                  href="${inviteUrl}"
                  style="display: inline-block; background: #000; color: #fff; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 600; margin: 16px 0;">
                  Accept invite
                </a>
                <p style="color: #999; font-size: 13px;">This link expires in 24 hours.</p>
              </div>
            `,
    });
    return { message: 'Invite sent' };
  }

  async acceptInvite(token: string) {
    let payload: InvitePayload;
    try {
      payload = this.jwtService.verify<InvitePayload>(token, {
        secret: this.configService.get('INVITE_SECRET'),
      });
    } catch {
      throw new BadRequestException('Invalid or Expired invite link');
    }
    let [user] = await this.drizzle.db
      .select()
      .from(users)
      .where(eq(users.email, payload.email))
      .limit(1);
    if (!user) {
      const [newUser] = await this.drizzle.db
        .insert(users)
        .values({ email: payload.email })
        .returning();
      user = newUser;
    }
    const existing = await this.drizzle.db
      .select()
      .from(orgMembers)
      .where(
        and(
          eq(orgMembers.userId, payload.orgId),
          eq(orgMembers.userId, user.id),
          isNull(orgMembers.removedAt),
        ),
      )
      .limit(1);

    if (existing.length > 0) {
      return { message: 'Already a member' };
    }

    await this.drizzle.db.insert(orgMembers).values({
      orgId: payload.orgId,
      userId: user.id,
      role: 'developer',
    });

    return { message: 'Invite accepted', email: user.email };
  }
}
