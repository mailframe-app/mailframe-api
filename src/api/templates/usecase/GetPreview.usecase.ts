import {
	ForbiddenException,
	Inject,
	Injectable,
	NotFoundException
} from '@nestjs/common'
import { ConfigType } from '@nestjs/config'

import { PrismaService } from '@/core/prisma/prisma.service'
import s3Config from '@/core/storage/config/s3.config'
import { getPublicUrl } from '@/core/storage/utils'

import { TemplatePreviewDto } from '../dtos'

@Injectable()
export class GetPreviewUseCase {
	constructor(
		private readonly prisma: PrismaService,
		@Inject(s3Config.KEY)
		private readonly s3Configuration: ConfigType<typeof s3Config>
	) {}

	async execute(id: string, userId: string): Promise<TemplatePreviewDto> {
		// 1. Находим шаблон с необходимыми данными
		const template = await this.prisma.emailTemplate.findUnique({
			where: { id },
			include: {
				preview: true,
				tags: {
					select: {
						id: true,
						name: true,
						slug: true
					}
				}
			}
		})

		if (!template) {
			throw new NotFoundException('Шаблон не найден')
		}

		// 2. Проверяем права доступа (владелец или системный шаблон)
		if (!template.isSystem && template.userId !== userId) {
			throw new ForbiddenException('У вас нет доступа к этому шаблону')
		}

		// 3. Получаем информацию об избранном
		const favoriteCount = await this.prisma.favorite.count({
			where: {
				userId,
				templateId: template.id
			}
		})

		// 4. Формируем URL превью
		let previewUrl: string | null = null
		if (template.preview) {
			previewUrl = getPublicUrl(
				this.s3Configuration.bucketName,
				template.preview.storageKey,
				{
					endpoint: this.s3Configuration.endpoint,
					publicEndpoint: this.s3Configuration.publicEndpoint,
					region: this.s3Configuration.region
				}
			)
		}

		return {
			id: template.id,
			name: template.name,
			variableMapping: template.variableMapping as Record<string, any>,
			previewUrl,
			isSystem: template.isSystem,
			isFavorite: favoriteCount > 0,
			tags: template.tags,
			createdAt: template.createdAt,
			updatedAt: template.updatedAt
		}
	}
}
