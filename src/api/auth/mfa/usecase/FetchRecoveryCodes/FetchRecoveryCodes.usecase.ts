import { Injectable, NotFoundException } from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'
import type { User } from '@/generated/client'

type RecoveryCodes = string[]

@Injectable()
export class FetchRecoveryCodesUsecase {
	public constructor(private readonly prismaService: PrismaService) {}

	public async execute(user: User): Promise<RecoveryCodes> {
		const mfa =
			await this.prismaService.multiFactorAuthentication.findUnique({
				where: {
					userId: user.id
				}
			})

		if (!mfa) {
			throw new NotFoundException(
				'Многофакторная аутентификация не включена для этого пользователя'
			)
		}

		return (mfa.recoveryCodes as RecoveryCodes) || []
	}
}
