import { InjectQueue } from '@nestjs/bullmq'
import {
	ForbiddenException,
	Inject,
	Injectable,
	NotFoundException
} from '@nestjs/common'
import { ConfigType } from '@nestjs/config'
import { Queue } from 'bullmq'

import { PrismaService } from '@/core/prisma/prisma.service'
import s3Config from '@/core/storage/config/s3.config'
import { StorageService } from '@/core/storage/storage.service'
import { getPublicUrl } from '@/core/storage/utils'
import { ScreenshotService } from '@/libs/screenshot/screenshot.service'

import { TemplateListItemDto, UpdateTemplateDto } from '../dtos'

@Injectable()
export class UpdateTemplateUseCase {
	constructor(
		private readonly prisma: PrismaService,
		private readonly storageService: StorageService,
		private readonly screenshotService: ScreenshotService,
		@Inject(s3Config.KEY)
		private readonly s3Configuration: ConfigType<typeof s3Config>,
		@InjectQueue('template-preview') private readonly previewQueue: Queue
	) {}

	async execute(
		id: string,
		dto: UpdateTemplateDto,
		userId: string
	): Promise<TemplateListItemDto> {
		// 1. Находим шаблон и проверяем права
		const templateToUpdate = await this.prisma.emailTemplate.findUnique({
			where: { id },
			include: { preview: true }
		})

		if (!templateToUpdate) {
			throw new NotFoundException('Шаблон не найден')
		}

		if (templateToUpdate.userId !== userId || templateToUpdate.isSystem) {
			throw new ForbiddenException(
				'Вы не можете редактировать этот шаблон'
			)
		}

		// 2. Проверяем существующие теги (если обновляются)
		const existingTags =
			dto.tagIds && dto.tagIds.length > 0
				? await this.prisma.templateTag.findMany({
						where: {
							id: { in: dto.tagIds },
							OR: [{ userId }, { userId: null }]
						},
						select: { id: true }
					})
				: []

		// 3. Обновляем шаблон в БД
		const updatedTemplate = await this.prisma.emailTemplate.update({
			where: { id },
			data: {
				name: dto.name,
				editorState:
					dto.editorState !== undefined ? dto.editorState : undefined,
				bodyHtml: dto.bodyHtml !== undefined ? dto.bodyHtml : undefined,
				variableMapping:
					dto.variableMapping !== undefined
						? dto.variableMapping
						: undefined,
				tags: dto.tagIds
					? { set: existingTags.map(tag => ({ id: tag.id })) }
					: undefined
			}
		})

		// 4. Проверяем, нужно ли обновить превью
		const shouldUpdatePreview = dto.bodyHtml !== undefined
		if (shouldUpdatePreview) {
			await this.previewQueue.add(
				'update-template-preview',
				{
					templateId: updatedTemplate.id,
					bodyHtml: dto.bodyHtml || '',
					userId
				},
				{
					removeOnComplete: true,
					removeOnFail: false,
					attempts: 3,
					backoff: {
						type: 'exponential',
						delay: 2000
					}
				}
			)
		}

		// 5. Получаем теги отдельно для ответа
		const templateTags = await this.prisma.templateTag.findMany({
			where: {
				templates: {
					some: {
						id: updatedTemplate.id
					}
				}
			},
			select: {
				id: true,
				name: true,
				slug: true
			}
		})

		// 6. Получаем информацию об избранном
		const favoriteCount = await this.prisma.favorite.count({
			where: {
				userId,
				templateId: updatedTemplate.id
			}
		})

		// 7. Формируем URL превью (используем существующий)
		let previewUrl: string | null = null
		if (templateToUpdate.preview) {
			previewUrl = getPublicUrl(
				this.s3Configuration.bucketName,
				templateToUpdate.preview.storageKey,
				{
					endpoint: this.s3Configuration.endpoint,
					publicEndpoint: this.s3Configuration.publicEndpoint,
					region: this.s3Configuration.region
				}
			)
		}

		return {
			id: updatedTemplate.id,
			name: updatedTemplate.name,
			isSystem: updatedTemplate.isSystem,
			previewUrl,
			tags: templateTags,
			isFavorite: favoriteCount > 0,
			createdAt: updatedTemplate.createdAt,
			updatedAt: updatedTemplate.updatedAt
		}
	}
}
