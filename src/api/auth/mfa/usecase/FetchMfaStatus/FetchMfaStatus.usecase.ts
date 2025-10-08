import { Injectable } from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'
import { TotpStatus, type User } from '@/generated/client'

import { MfaStatusResponse } from '../../dtos'

@Injectable()
export class FetchMfaStatusUsecase {
	public constructor(private readonly prismaService: PrismaService) {}

	public async execute(user: User): Promise<MfaStatusResponse> {
		const mfa =
			await this.prismaService.multiFactorAuthentication.findUnique({
				where: {
					userId: user.id
				},
				include: {
					totp: true
				}
			})

		return {
			totpMfa: mfa?.totp?.status === TotpStatus.ENABLED,
			recoveryActive: mfa?.recoveryCodes?.length > 0 || false
		}
	}
}
