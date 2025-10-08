import { Injectable, InternalServerErrorException } from '@nestjs/common'
import { PinoLogger } from 'nestjs-pino'

import { PrismaService } from '@/core/prisma/prisma.service'
import { StorageService } from '@/core/storage/storage.service'
import { ContactImportStatus, ContactImportType } from '@/generated/client'
import { FileParsingService } from '@/libs/file-parsing/file-parsing.service'

import { UploadResponseDto } from '../dtos'

@Injectable()
export class UploadFileUsecase {
	constructor(
		private readonly prisma: PrismaService,
		private readonly storageService: StorageService,
		private readonly logger: PinoLogger,
		private readonly fileParsingService: FileParsingService
	) {}

	async execute(
		userId: string,
		file: Express.Multer.File
	): Promise<UploadResponseDto> {
		const s3Folder = `imports/${userId}`
		let uploadResult: { key: string; url: string }

		try {
			uploadResult = await this.storageService.uploadFile(file, s3Folder)
		} catch (error) {
			this.logger.error(error, 'Failed to upload file to S3.')
			throw new InternalServerErrorException(
				'Не удалось загрузить файл в хранилище.'
			)
		}

		const importRecord = await this.prisma.contactImport.create({
			data: {
				userId,
				s3FileKey: uploadResult.key,
				fileName: file.originalname,
				importType: ContactImportType.FILE,
				status: ContactImportStatus.PROCESSING
			}
		})

		const headers = await this.fileParsingService.getHeaders(
			file.buffer,
			file.mimetype
		)

		return {
			importId: importRecord.id,
			headers
		}
	}
}
