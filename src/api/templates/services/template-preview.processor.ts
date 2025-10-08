import { Processor, WorkerHost } from '@nestjs/bullmq'
import { Inject, Injectable } from '@nestjs/common'
import { ConfigType } from '@nestjs/config'
import { Job } from 'bullmq'
import { PinoLogger } from 'nestjs-pino'

import { PrismaService } from '@/core/prisma/prisma.service'
import s3Config from '@/core/storage/config/s3.config'
import { StorageService } from '@/core/storage/storage.service'
import { ScreenshotService } from '@/libs/screenshot/screenshot.service'

interface UpdatePreviewJobData {
	templateId: string
	bodyHtml: string
	userId: string
}

@Processor('template-preview')
@Injectable()
export class TemplatePreviewProcessor extends WorkerHost {
	constructor(
		private readonly prisma: PrismaService,
		private readonly storageService: StorageService,
		private readonly screenshotService: ScreenshotService,
		@Inject(s3Config.KEY)
		private readonly s3Configuration: ConfigType<typeof s3Config>,
		private readonly logger: PinoLogger
	) {
		super()
	}

	public async process(job: Job<UpdatePreviewJobData>) {
		const { templateId, bodyHtml, userId } = job.data

		this.logger.info(
			{ templateId, userId },
			'Начинаем обновление превью шаблона'
		)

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

			// Подготавливаем кастомный ключ файла (тот же что был)
			const customKey = `previews/templates/${userId}/template-${templateId}-preview.png`

			// Перезаписываем файл в S3 с тем же ключом
			await this.storageService.uploadFileBuffer(
				screenshotBuffer,
				customKey,
				'image/png'
			)

			this.logger.info(
				{ templateId, customKey },
				'Превью шаблона успешно обновлено'
			)
		} catch (error) {
			this.logger.error(
				{
					templateId,
					userId,
					error:
						error instanceof Error ? error.message : String(error)
				},
				'Ошибка при обновлении превью шаблона'
			)
			throw error
		}
	}
}
