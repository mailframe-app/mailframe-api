import { BadRequestException, Injectable } from '@nestjs/common'
import { randomBytes } from 'crypto'
import { TOTP } from 'otpauth'

import { PrismaService } from '@/core/prisma/prisma.service'
import { TotpStatus, type User } from '@/generated/client'

import { TotpEnableRequest } from '../../dtos'

type RecoveryCodes = string[]

@Injectable()
export class EnableTotpUsecase {
	public constructor(private readonly prismaService: PrismaService) {}

	public async execute(user: User, dto: TotpEnableRequest): Promise<boolean> {
		const { secret, pin } = dto

		const totp = new TOTP({
			issuer: 'MailFrame',
			label: `${user.email}`,
			algorithm: 'SHA1',
			digits: 6,
			secret
		})

		const delta = totp.validate({ token: pin })

		if (delta === null) {
			throw new BadRequestException('Неверный код')
		}

		const mfa =
			await this.prismaService.multiFactorAuthentication.findUnique({
				where: {
					userId: user.id
				}
			})

		if (!mfa.recoveryCodes || mfa.recoveryCodes.length === 0) {
			const recoveryCodes = this.generateRecovery()

			await this.prismaService.multiFactorAuthentication.update({
				where: {
					userId: user.id
				},
				data: {
					recoveryCodes
				}
			})
		}

		await this.prismaService.totp.update({
			where: {
				id: mfa.totpId
			},
			data: {
				status: TotpStatus.ENABLED
			}
		})

		return true
	}

	private generateRecovery(): RecoveryCodes {
		const recoveryCodes = Array.from({ length: 12 }, () => {
			const code = randomBytes(5).toString('hex')

			return `${code.slice(0, 5)}-${code.slice(5)}`
		})

		return recoveryCodes
	}
}
