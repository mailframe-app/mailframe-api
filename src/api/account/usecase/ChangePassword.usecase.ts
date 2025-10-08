import { BadRequestException, Injectable } from '@nestjs/common'
import { hash, verify } from 'argon2'

import { PrismaService } from '@/core/prisma/prisma.service'
import { User } from '@/generated/client'

import { ChangePasswordRequest } from '../dtos'

@Injectable()
export class ChangePasswordUsecase {
	constructor(private readonly prismaService: PrismaService) {}

	async execute(user: User, command: ChangePasswordRequest) {
		const { newPassword, currentPassword } = command

		const dbUser = await this.prismaService.user.findUnique({
			where: { id: user.id },
			select: { password: true }
		})

		if (!dbUser?.password) {
			throw new BadRequestException(
				'Не удалось получить текущий пароль пользователя'
			)
		}

		const isMatch = await verify(dbUser.password, currentPassword)
		if (!isMatch) {
			throw new BadRequestException('Неверный текущий пароль')
		}

		await this.prismaService.user.update({
			where: {
				id: user.id
			},
			data: {
				password: await hash(newPassword)
			}
		})

		return {
			success: true,
			message: 'Пароль успешно изменен'
		}
	}
}
