import {
	ForbiddenException,
	Inject,
	Injectable,
	NotFoundException
} from '@nestjs/common'
import { ConfigType } from '@nestjs/config'

import { PrismaService } from '@/core/prisma/prisma.service'
import s3Config from '@/core/storage/config/s3.config'
import { StorageService } from '@/core/storage/storage.service'
import { getPublicUrl } from '@/core/storage/utils'

import { TemplateListItemDto } from '../dtos'

@Injectable()
export class DuplicateTemplateUseCase {
	constructor(
		private readonly prisma: PrismaService,
		private readonly storageService: StorageService,
		@Inject(s3Config.KEY)
		private readonly s3Configuration: ConfigType<typeof s3Config>
	) {}

	async execute(
		templateId: string,
		userId: string
	): Promise<TemplateListItemDto> {
		// 1. Находим исходный шаблон
		const originalTemplate = await this.prisma.emailTemplate.findUnique({
			where: { id: templateId },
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

		if (!originalTemplate) {
			throw new NotFoundException('Шаблон не найден')
		}

		// 2. Проверяем права доступа (владелец или системный шаблон)
		if (!originalTemplate.isSystem && originalTemplate.userId !== userId) {
			throw new ForbiddenException('У вас нет доступа к этому шаблону')
		}

		// 3. Создаем копию шаблона
		const duplicatedTemplate = await this.prisma.emailTemplate.create({
			data: {
				name: `Копия ${originalTemplate.name}`,
				editorState: originalTemplate.editorState,
				bodyHtml: originalTemplate.bodyHtml,
				variableMapping: (originalTemplate as any).variableMapping,
				userId,
				isSystem: false,
				previewId: null,
				tags: {
					connect: originalTemplate.tags.map(tag => ({ id: tag.id }))
				}
			}
		})

		let previewUrl: string | null = null

		// 4. Копируем превью (если есть)
		if (originalTemplate.preview) {
			try {
				// Скачиваем оригинальный файл превью
				const originalBuffer = await this.storageService.downloadFile(
					originalTemplate.preview.storageKey
				)

				// Подготавливаем новый ключ для копии
				const newPreviewKey = `previews/templates/${userId}/template-${duplicatedTemplate.id}-preview.png`

				// Загружаем копию в S3
				const { key } = await this.storageService.uploadFileBuffer(
					originalBuffer,
					newPreviewKey,
					'image/png'
				)

				// Создаем новую запись StorageFile
				const newPreviewFile = await this.prisma.storageFile.create({
					data: {
						name: `template-${duplicatedTemplate.id}-preview.png`,
						storageKey: key,
						mimeType: 'image/png',
						size: originalBuffer.length,
						metadata: {
							type: 'template_preview',
							templateId: duplicatedTemplate.id,
							duplicatedFrom: originalTemplate.preview.id
						},
						userId,
						status: 'AVAILABLE'
					}
				})

				// Связываем шаблон с новым превью
				await this.prisma.emailTemplate.update({
					where: { id: duplicatedTemplate.id },
					data: { previewId: newPreviewFile.id }
				})

				// Генерируем URL превью
				previewUrl = getPublicUrl(
					this.s3Configuration.bucketName,
					key,
					{
						endpoint: this.s3Configuration.endpoint,
						publicEndpoint: this.s3Configuration.publicEndpoint,
						region: this.s3Configuration.region
					}
				)
			} catch (error) {
				console.error('Ошибка копирования превью:', error)
			}
		}

		return {
			id: duplicatedTemplate.id,
			name: duplicatedTemplate.name,
			isSystem: duplicatedTemplate.isSystem,
			previewUrl,
			tags: originalTemplate.tags,
			isFavorite: false,
			createdAt: duplicatedTemplate.createdAt,
			updatedAt: duplicatedTemplate.updatedAt
		}
	}
}
