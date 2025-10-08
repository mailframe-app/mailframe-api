import {
	BadRequestException,
	Injectable,
	NotFoundException,
	UnauthorizedException
} from '@nestjs/common'
import { TOTP } from 'otpauth'

import { PrismaService } from '@/core/prisma/prisma.service'
import { RedisService } from '@/core/redis/redis.service'
import { TotpStatus, type User } from '@/generated/client'

import { MfaRecoveryRequest, MfaTotpRequest } from '../../dtos'

@Injectable()
export class VerifyMfaUsecase {
	public constructor(
		private readonly prismaService: PrismaService,
		private readonly redisService: RedisService
	) {}

	public async execute(
		dto: MfaTotpRequest | MfaRecoveryRequest,
		ip: string,
		userAgent: string
	) {
		const ticket = await this.redisService.hgetall(
			`mfa_tickets:${dto.ticket}`
		)

		if (!ticket || !ticket.userId)
			throw new BadRequestException('Неверный или истекший MFA тикет')

		const user = await this.prismaService.user.findUnique({
			where: {
				id: ticket.userId
			}
		})

		if (!user) throw new NotFoundException('Пользователь не найден')

		if ('totpCode' in dto) {
			if (!ticket.allowedMethods.includes('Totp')) {
				throw new BadRequestException('Метод TOTP не разрешен')
			}

			await this.verifyTotpCode(user, dto.totpCode)
		} else if ('recoveryCode' in dto) {
			if (!ticket.allowedMethods.includes('Recovery')) {
				throw new BadRequestException(
					'Метод восстановления не разрешен'
				)
			}

			await this.verifyRecoveryCode(user, dto.recoveryCode)
		}

		await this.prismaService.user.update({
			where: { id: user.id },
			data: { lastLoginAt: new Date() }
		})

		const session = await this.redisService.createSession(
			user,
			ip,
			userAgent
		)

		await this.redisService.del(`mfa_tickets:${dto.ticket}`)

		return session
	}

	private async verifyTotpCode(
		user: User,
		totpCode: string
	): Promise<boolean> {
		const mfa =
			await this.prismaService.multiFactorAuthentication.findUnique({
				where: {
					userId: user.id
				},
				include: {
					totp: true
				}
			})

		if (!mfa || !mfa.totp || mfa.totp.status !== TotpStatus.ENABLED)
			throw new NotFoundException('TOTP не активирован')

		const totp = new TOTP({
			issuer: 'MailFrame',
			label: `${user.email}`,
			algorithm: 'SHA1',
			digits: 6,
			secret: mfa.totp.secret
		})

		const isValid = totp.validate({ token: totpCode }) !== null

		if (!isValid) throw new UnauthorizedException('Неверный код')

		return true
	}

	private async verifyRecoveryCode(
		user: User,
		recoveryCode: string
	): Promise<boolean> {
		const mfa =
			await this.prismaService.multiFactorAuthentication.findUnique({
				where: {
					userId: user.id
				}
			})

		if (
			!mfa ||
			!mfa.recoveryCodes ||
			!mfa.recoveryCodes.includes(recoveryCode)
		)
			throw new UnauthorizedException('Неверный код восстановления')

		return true
	}
}
