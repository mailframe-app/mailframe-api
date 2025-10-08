import { Inject, Injectable } from '@nestjs/common'
import { ConfigType } from '@nestjs/config'

import { PrismaService } from '@/core/prisma/prisma.service'
import s3Config from '@/core/storage/config/s3.config'
import { StorageService } from '@/core/storage/storage.service'
import { getPublicUrl } from '@/core/storage/utils'
import { ScreenshotService } from '@/libs/screenshot/screenshot.service'

import { CreateTemplateDto, TemplateListItemDto } from '../dtos'

@Injectable()
export class CreateTemplateUseCase {
	constructor(
		private readonly prisma: PrismaService,
		private readonly storageService: StorageService,
		private readonly screenshotService: ScreenshotService,
		@Inject(s3Config.KEY)
		private readonly s3Configuration: ConfigType<typeof s3Config>
	) {}

	async execute(
		dto: CreateTemplateDto,
		userId: string
	): Promise<TemplateListItemDto> {
		const {
			name = 'Новый шаблон',
			editorState,
			bodyHtml,
			variableMapping,
			tagIds
		} = dto

		// 1. Проверяем существующие теги
		const existingTags =
			tagIds && tagIds.length > 0
				? await this.prisma.templateTag.findMany({
						where: {
							id: { in: tagIds },
							OR: [{ userId }, { userId: null }]
						},
						select: { id: true }
					})
				: []

		// 2. Создаем шаблон в БД
		const newTemplate = await this.prisma.emailTemplate.create({
			data: {
				name,
				editorState: editorState || null,
				bodyHtml: bodyHtml || null,
				variableMapping: variableMapping || null,
				userId,
				isSystem: false,
				previewId: null,
				tags:
					existingTags.length > 0
						? {
								connect: existingTags.map(tag => ({
									id: tag.id
								}))
							}
						: undefined
			}
		})

		// Получаем теги отдельно
		const templateTags = await this.prisma.templateTag.findMany({
			where: {
				templates: {
					some: {
						id: newTemplate.id
					}
				}
			},
			select: {
				id: true,
				name: true,
				slug: true
			}
		})

		let previewUrl: string | null = null

		// 3. Генерируем превью
		try {
			let screenshotBuffer: Buffer

			// Определяем тип превью
			if (!bodyHtml || bodyHtml.trim() === '') {
				// Пустой шаблон - используем статический превью
				screenshotBuffer =
					await this.screenshotService.generateEmptyPreview()
			} else {
				// Есть контент - генерируем из HTML
				screenshotBuffer =
					await this.screenshotService.generateFromHtml(bodyHtml)
			}

			// Подготавливаем кастомный ключ файла
			const customKey = `previews/templates/${userId}/template-${newTemplate.id}-preview.png`

			// Загружаем в S3 с кастомным именем
			const { key } = await this.storageService.uploadFileBuffer(
				screenshotBuffer,
				customKey,
				'image/png'
			)

			// Создаем запись в StorageFile
			const previewFile = await this.prisma.storageFile.create({
				data: {
					name: `template-${newTemplate.id}-preview.png`,
					storageKey: key,
					mimeType: 'image/png',
					size: screenshotBuffer.length,
					metadata: {
						type: 'template_preview',
						templateId: newTemplate.id
					},
					userId,
					status: 'AVAILABLE'
				}
			})

			// Связываем шаблон с превью
			await this.prisma.emailTemplate.update({
				where: { id: newTemplate.id },
				data: { previewId: previewFile.id }
			})

			// Генерируем публичный URL
			previewUrl = getPublicUrl(this.s3Configuration.bucketName, key, {
				endpoint: this.s3Configuration.endpoint,
				publicEndpoint: this.s3Configuration.publicEndpoint,
				region: this.s3Configuration.region
			})
		} catch (error) {
			console.error('Ошибка генерации превью шаблона:', error)
			// Продолжаем без превью
		}

		return {
			id: newTemplate.id,
			name: newTemplate.name,
			isSystem: newTemplate.isSystem,
			previewUrl,
			tags: templateTags.map(tag => ({
				id: tag.id,
				name: tag.name,
				slug: tag.slug
			})),
			isFavorite: false, // Новый шаблон не в избранном
			createdAt: newTemplate.createdAt,
			updatedAt: newTemplate.updatedAt
		}
	}
}
