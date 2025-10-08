import { Injectable } from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'

import { UpdateInfoDto } from '../../dtos'

@Injectable()
export class UpdateProfileUsecase {
	constructor(private readonly prismaService: PrismaService) {}

	async execute(userId: string, dto: UpdateInfoDto) {
		const scalarUpdateData: Record<string, any> = {}
		const preferencesUpdateData: Record<string, any> = {}
		const changes: string[] = []

		if (dto.displayName !== undefined) {
			scalarUpdateData.displayName = dto.displayName
			changes.push('отображаемое имя')
		}
		if (dto.city !== undefined) {
			scalarUpdateData.city = dto.city
			changes.push('город')
		}
		if (dto.organization !== undefined) {
			scalarUpdateData.organization = dto.organization
			changes.push('организацию')
		}
		if (dto.birthDate !== undefined) {
			scalarUpdateData.birthDate = new Date(dto.birthDate)
			changes.push('дату рождения')
		}
		if (dto.timezone !== undefined) {
			preferencesUpdateData.timezone = dto.timezone
			changes.push('часовой пояс')
		}

		if (
			Object.keys(scalarUpdateData).length === 0 &&
			Object.keys(preferencesUpdateData).length === 0
		) {
			return {
				status: 'success',
				message: 'Информация профиля не изменилась'
			}
		}

		const finalUpdateData = { ...scalarUpdateData }

		if (Object.keys(preferencesUpdateData).length > 0) {
			const user = await this.prismaService.user.findUnique({
				where: { id: userId },
				select: { preferences: true }
			})
			const currentPreferences =
				(user.preferences as Record<string, any>) || {}
			finalUpdateData.preferences = {
				...currentPreferences,
				...preferencesUpdateData
			}
		}

		await this.prismaService.user.update({
			where: { id: userId },
			data: finalUpdateData
		})

		return {
			status: 'success',
			message: `Успешно обновлено: ${changes.join(', ')}`
		}
	}
}
