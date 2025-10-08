import {
	BadRequestException,
	Injectable,
	NotFoundException
} from '@nestjs/common'
import { hash } from 'argon2'

import { PrismaService } from '@/core/prisma/prisma.service'

import { PasswordResetRequest } from '../dtos'

@Injectable()
export class PasswordResetUsecase {
	constructor(private readonly prismaService: PrismaService) {}

	async execute(token: string, dto: PasswordResetRequest) {
		const { password } = dto

		const reset = await this.prismaService.passwordReset.findUnique({
			where: {
				token
			}
		})

		if (!reset) {
			throw new NotFoundException(
				'Ссылка для сброса пароля недействительна.'
			)
		}

		if (new Date() > reset.expiry) {
			throw new BadRequestException('Срок действия ссылки истек.')
		}

		await this.prismaService.user.update({
			where: {
				id: reset.userId
			},
			data: {
				password: await hash(password)
			}
		})

		await this.prismaService.passwordReset.delete({
			where: {
				id: reset.id
			}
		})

		return {
			success: true,
			message: 'Пароль успешно изменен.'
		}
	}
}
