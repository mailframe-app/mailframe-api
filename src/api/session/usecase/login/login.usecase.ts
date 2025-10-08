import {
	BadRequestException,
	Injectable,
	NotFoundException,
	UnauthorizedException
} from '@nestjs/common'
import { verify } from 'argon2'
import { PinoLogger } from 'nestjs-pino'

import { PrismaService } from '@/core/prisma/prisma.service'
import { RedisService } from '@/core/redis/redis.service'
import { TotpStatus } from '@/generated/client'

import { LoginRequest } from '../../dtos'

@Injectable()
export class LoginUsecase {
	constructor(
		private readonly prismaService: PrismaService,
		private readonly redisService: RedisService,
		private readonly logger: PinoLogger
	) {}

	async execute(command: LoginRequest, ip: string, userAgent: string) {
		const { email, password } = command

		const user = await this.prismaService.user.findFirst({
			where: {
				email
			}
		})

		if (!user) throw new NotFoundException('Неверный логин или пароль.')

		if (user.isBlocked) {
			throw new UnauthorizedException('Аккаунт заблокирован.')
		}

		if (!user.password) {
			throw new BadRequestException(
				'Этот аккаунт зарегистрирован через внешний провайдер (Google или Yandex)'
			)
		}

		const isValidPassword = await verify(user.password, password)

		if (!isValidPassword)
			throw new NotFoundException('Неверный логин или пароль')

		const mfa =
			await this.prismaService.multiFactorAuthentication.findUnique({
				where: {
					userId: user.id
				},
				include: {
					totp: true
				}
			})

		if (mfa && mfa.recoveryCodes.length > 0) {
			const allowedMethods: string[] = []

			if (mfa.totp?.status === TotpStatus.ENABLED)
				allowedMethods.push('Totp')
			if (mfa.recoveryCodes.length > 0) allowedMethods.push('Recovery')

			const ticket = await this.redisService.createMfaTicket(
				user.id,
				allowedMethods
			)

			return ticket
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

		return session
	}
}
