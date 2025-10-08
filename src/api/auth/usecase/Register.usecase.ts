import {
	BadRequestException,
	ConflictException,
	Injectable
} from '@nestjs/common'
import { hash } from 'argon2'
import validate from 'deep-email-validator'

import { PostRegistrationService } from '@/api/users/post-registration.service'
import { PrismaService } from '@/core/prisma/prisma.service'
import { RedisService } from '@/core/redis/redis.service'
import { sanitizeUserName } from '@/core/utils/name-validation.util'

import { CreateUserRequest } from '../dtos'

@Injectable()
export class RegisterUsecase {
	constructor(
		private readonly prismaService: PrismaService,
		private readonly redisService: RedisService,
		private readonly postRegistration: PostRegistrationService
	) {}

	async execute(command: CreateUserRequest, ip: string, userAgent: string) {
		const { name, password } = command
		const email = command.email.toLowerCase()

		const sanitizedName = sanitizeUserName(name)

		const { valid } = await validate({
			email: email,
			validateSMTP: false
		})

		if (!valid) {
			throw new BadRequestException('Введен некорректный email')
		}

		const isExists = await this.prismaService.user.findFirst({
			where: {
				email
			}
		})

		if (isExists) {
			throw new ConflictException(
				'Пользователь с таким email уже существует'
			)
		}

		const user = await this.prismaService.user.create({
			data: {
				displayName: sanitizedName,
				email,
				password: await hash(password),
				preferences: {
					theme: 'presetGpnDefault',
					isOnboardingCompleted: false,
					timezone: 'Europe/Moscow'
				}
			}
		})

		await this.postRegistration.setupNewUser(user, {
			displayName: sanitizedName
		})

		const session = await this.redisService.createSession(
			user,
			ip,
			userAgent
		)

		return session
	}
}
