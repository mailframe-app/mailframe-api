import { Inject, Injectable } from '@nestjs/common'
import { ConfigType } from '@nestjs/config'

import { PrismaService } from '@/core/prisma/prisma.service'
import s3Config from '@/core/storage/config/s3.config'
import { StorageService } from '@/core/storage/storage.service'
import { getPublicUrl } from '@/core/storage/utils'
import { ScreenshotService } from '@/libs/screenshot/screenshot.service'

import { BlockResponseDto, CreateBlockDto } from '../dtos'

@Injectable()
export class CreateBlockUseCase {
	constructor(
		private readonly prisma: PrismaService,
		private readonly storageService: StorageService,
		private readonly screenshotService: ScreenshotService,
		@Inject(s3Config.KEY)
		private readonly s3Configuration: ConfigType<typeof s3Config>
	) {}

	async execute(
		dto: CreateBlockDto,
		userId: string
	): Promise<BlockResponseDto> {
		const { name, content, html, tags } = dto

		// Перед созданием блока добавить проверку существующих тегов
		const existingTags =
			tags && tags.length > 0
				? await this.prisma.templateTag.findMany({
						where: {
							id: { in: tags },
							OR: [{ userId }, { userId: null }]
						},
						select: { id: true }
					})
				: []

		const newBlock = await this.prisma.reusableBlock.create({
			data: {
				name,
				content,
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
			},
			include: {
				tags: true
			}
		})

		let previewUrl: string | null = null

		// 2. Генерируем превью из HTML
		try {
			// Генерируем скриншот
			const screenshotBuffer =
				await this.screenshotService.generateFromHtml(html)

			// Подготавливаем файл
			const fileName = `block-${newBlock.id}-preview.png`
			const file = {
				buffer: screenshotBuffer,
				originalname: fileName,
				mimetype: 'image/png',
				size: screenshotBuffer.length
			} as Express.Multer.File

			// Загружаем в S3
			const s3FolderPath = `previews/blocks/${userId}`
			const { key } = await this.storageService.uploadFile(
				file,
				s3FolderPath
			)

			// Создаем запись в StorageFile
			const previewFile = await this.prisma.storageFile.create({
				data: {
					name: fileName,
					storageKey: key,
					mimeType: 'image/png',
					size: screenshotBuffer.length,
					metadata: {
						type: 'block_preview',
						blockId: newBlock.id
					},
					userId,
					status: 'AVAILABLE'
				}
			})

			// Связываем блок с превью
			await this.prisma.reusableBlock.update({
				where: { id: newBlock.id },
				data: { previewId: previewFile.id }
			})

			// Генерируем публичный URL
			previewUrl = getPublicUrl(this.s3Configuration.bucketName, key, {
				endpoint: this.s3Configuration.endpoint,
				publicEndpoint: this.s3Configuration.publicEndpoint,
				region: this.s3Configuration.region
			})
		} catch (error) {
			console.error('Ошибка генерации превью:', error)
			// Продолжаем без превью
		}

		return {
			id: newBlock.id,
			name: newBlock.name,
			content: newBlock.content as object,
			isSystem: newBlock.isSystem,
			previewUrl,
			tags: newBlock.tags.map(tag => ({
				id: tag.id,
				name: tag.name,
				slug: tag.slug
			})),
			isFavorite: false,
			createdAt: newBlock.createdAt,
			updatedAt: newBlock.updatedAt
		}
	}
}
