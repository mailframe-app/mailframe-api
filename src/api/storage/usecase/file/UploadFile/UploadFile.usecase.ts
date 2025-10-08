import { InjectQueue } from '@nestjs/bullmq'
import {
	ConflictException,
	Injectable,
	NotFoundException
} from '@nestjs/common'
import { Queue } from 'bullmq'
import { PinoLogger } from 'nestjs-pino'
import * as sharp from 'sharp'

import { UploadFileDto } from '@/api/storage/dtos/request/upload-file.dto'
import { PrismaService } from '@/core/prisma/prisma.service'
import { StorageService } from '@/core/storage/storage.service'
import { Prisma } from '@/generated/client'

@Injectable()
export class UploadFileUsecase {
	constructor(
		private readonly prisma: PrismaService,
		private readonly storageService: StorageService,
		private readonly logger: PinoLogger,
		@InjectQueue('storage-jobs') private readonly storageQueue: Queue
	) {}

	async execute(
		file: Express.Multer.File,
		userId: string,
		payload: UploadFileDto
	) {
		if (payload.folderId) {
			const folderExists = await this.prisma.storageFolder.findFirst({
				where: { id: payload.folderId, userId }
			})
			if (!folderExists) {
				throw new NotFoundException('Целевая папка не найдена.')
			}
		}

		const nameConflict = await this.prisma.storageFile.findFirst({
			where: {
				name: file.originalname,
				userId,
				folderId: payload.folderId ?? null
			}
		})

		if (nameConflict) {
			throw new ConflictException(
				'Файл с таким именем уже существует в этой папке.'
			)
		}

		let metadata: Prisma.JsonValue = {}
		if (file.mimetype.startsWith('image/')) {
			try {
				const imageMeta = await sharp(file.buffer).metadata()
				metadata = {
					width: imageMeta.width,
					height: imageMeta.height,
					format: imageMeta.format
				}
			} catch (error) {
				this.logger.warn(
					{
						error:
							error instanceof Error
								? error.message
								: String(error),
						userId
					},
					'Не удалось извлечь метаданные из изображения'
				)
			}
		}

		const s3FolderPath = `files/${userId}`
		const { key } = await this.storageService.uploadFile(file, s3FolderPath)

		const newFile = await this.prisma.storageFile.create({
			data: {
				name: file.originalname,
				storageKey: key,
				mimeType: file.mimetype,
				size: file.size,
				metadata: metadata,
				user: { connect: { id: userId } },
				folder: payload.folderId
					? { connect: { id: payload.folderId } }
					: undefined,
				status: 'AVAILABLE'
			}
		})

		if (file.mimetype.startsWith('image/')) {
			await this.storageQueue.add(
				'generate-thumbnail',
				{
					fileId: newFile.id,
					storageKey: newFile.storageKey
				},
				{
					removeOnComplete: true,
					removeOnFail: true
				}
			)
		}

		return newFile
	}
}
