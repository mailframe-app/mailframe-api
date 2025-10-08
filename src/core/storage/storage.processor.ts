import { Processor, WorkerHost } from '@nestjs/bullmq'
import { Injectable } from '@nestjs/common'
import { Job } from 'bullmq'
import { PinoLogger } from 'nestjs-pino'
import * as path from 'path'
import * as sharp from 'sharp'

import { PrismaService } from '@/core/prisma/prisma.service'
import { StorageService } from '@/core/storage/storage.service'

@Processor('storage-jobs')
@Injectable()
export class StorageProcessor extends WorkerHost {
	constructor(
		private readonly prisma: PrismaService,
		private readonly storageService: StorageService,
		private readonly logger: PinoLogger
	) {
		super()
	}

	public async process(job: Job<{ fileId: string; storageKey: string }>) {
		const { fileId, storageKey } = job.data
		this.logger.info(
			{ fileId, storageKey },
			'Начинаем задачу по генерации превью'
		)

		try {
			const file = await this.prisma.storageFile.findUnique({
				where: { id: fileId }
			})

			if (!file) {
				throw new Error(`Файл с ID ${fileId} не найден.`)
			}

			const originalBuffer =
				await this.storageService.downloadFile(storageKey)

			const thumbnailBuffer = await sharp(originalBuffer)
				.resize(200, 200, { fit: 'inside' })
				.toBuffer()

			const { dir, name, ext } = path.parse(storageKey)
			const thumbnailKey = `${dir}/${name}-thumbnail200x200${ext}`

			await this.storageService.uploadFileBuffer(
				thumbnailBuffer,
				thumbnailKey,
				file.mimeType
			)

			await this.prisma.storageFile.update({
				where: { id: fileId },
				data: { thumbnailKey: thumbnailKey }
			})

			this.logger.info(
				{ fileId, thumbnailKey },
				'Генерация превью успешно завершена'
			)
		} catch (error) {
			this.logger.error(
				{
					fileId,
					storageKey,
					error:
						error instanceof Error ? error.message : String(error)
				},
				'Ошибка при генерации превью'
			)
			throw error
		}
	}
}
