import {
	BadRequestException,
	Injectable,
	NotFoundException
} from '@nestjs/common'
import { verify } from 'argon2'

import { PrismaService } from '@/core/prisma/prisma.service'
import { TotpStatus, type User } from '@/generated/client'

import { TotpDisableRequest } from '../../dtos'

@Injectable()
export class DisableTotpUsecase {
	public constructor(private readonly prismaService: PrismaService) {}

	public async execute(
		user: User,
		dto: TotpDisableRequest
	): Promise<boolean> {
		const { password } = dto

		const isValidPassword = await verify(user.password, password)

		if (!isValidPassword) {
			throw new BadRequestException('Неверный пароль')
		}

		const mfa =
			await this.prismaService.multiFactorAuthentication.findUnique({
				where: {
					userId: user.id
				},
				include: {
					totp: true
				}
			})

		if (
			!mfa?.totpId ||
			!mfa.totp ||
			mfa.totp.status !== TotpStatus.ENABLED
		) {
			throw new NotFoundException('У вас не включён TOTP')
		}

		await this.prismaService.totp.update({
			where: {
				id: mfa.totpId
			},
			data: {
				secret: null,
				status: TotpStatus.DISABLED
			}
		})

		await this.prismaService.multiFactorAuthentication.update({
			where: {
				userId: user.id
			},
			data: {
				recoveryCodes: []
			}
		})

		return true
	}
}
