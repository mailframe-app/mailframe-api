import { Injectable } from '@nestjs/common'
import { randomBytes } from 'crypto'

import { PrismaService } from '@/core/prisma/prisma.service'
import type { User } from '@/generated/client'

type RecoveryCodes = string[]

@Injectable()
export class RegenerateRecoveryCodesUsecase {
	public constructor(private readonly prismaService: PrismaService) {}

	public async execute(user: User): Promise<RecoveryCodes> {
		const recoveryCodes = this.generateRecovery()

		const mfa = await this.prismaService.multiFactorAuthentication.update({
			where: {
				userId: user.id
			},
			data: {
				recoveryCodes
			}
		})

		return (mfa.recoveryCodes as RecoveryCodes) || []
	}

	private generateRecovery(): RecoveryCodes {
		const recoveryCodes = Array.from({ length: 12 }, () => {
			const code = randomBytes(5).toString('hex')

			return `${code.slice(0, 5)}-${code.slice(5)}`
		})

		return recoveryCodes
	}
}
