import { BadRequestException, Inject, Injectable } from '@nestjs/common'
import { ConfigType } from '@nestjs/config'
import { PinoLogger } from 'nestjs-pino'

import { PrismaService } from '@/core/prisma/prisma.service'
import s3Config from '@/core/storage/config/s3.config'
import { StorageService } from '@/core/storage/storage.service'
import { extractKeyFromUrl } from '@/core/storage/utils/s3-key.util'

@Injectable()
export class UploadAvatarUsecase {
	constructor(
		private readonly prismaService: PrismaService,
		private readonly storageService: StorageService,
		private readonly logger: PinoLogger,
		@Inject(s3Config.KEY)
		private readonly s3Configuration: ConfigType<typeof s3Config>
	) {}

	async execute(userId: string, file: Express.Multer.File) {
		try {
			// Валидация типа файла
			const allowedMimeTypes = [
				'image/png',
				'image/jpeg',
				'image/jpg',
				'image/webp'
			]
			if (!allowedMimeTypes.includes(file.mimetype)) {
				throw new BadRequestException(
					'Неподдерживаемый формат файла. Разрешены только PNG, JPG, JPEG и WEBP'
				)
			}

			const maxSize = 5 * 1024 * 1024 // 5MB
			if (file.size > maxSize) {
				throw new BadRequestException(
					'Размер файла превышает максимально допустимый (5MB)'
				)
			}

			const currentUser = await this.prismaService.user.findUnique({
				where: { id: userId },
				select: { avatar: true }
			})

			if (!currentUser) {
				throw new BadRequestException('Пользователь не найден')
			}

			const folderPath = `avatars/${userId}`
			const { url } = await this.storageService.uploadFile(
				file,
				folderPath
			)

			await this.prismaService.user.update({
				where: { id: userId },
				data: { avatar: url }
			})

			// Удаление старого аватара из S3 (если существовал)
			if (currentUser.avatar) {
				try {
					const oldKey = extractKeyFromUrl(
						currentUser.avatar,
						this.s3Configuration.bucketName,
						this.s3Configuration.endpoint
					)
					if (oldKey && oldKey.startsWith(`avatars/${userId}`)) {
						await this.storageService.deleteFile(oldKey)
					}
				} catch (error) {
					this.logger.warn(
						{
							userId,
							oldAvatar: currentUser.avatar,
							error:
								error instanceof Error
									? error.message
									: 'Unknown error'
						},
						'Не удалось удалить старый аватар'
					)
				}
			}

			return {
				status: 'success',
				message: `Аватар успешно загружен, ${url}`
			}
		} catch {
			throw new BadRequestException('Не удалось загрузить аватар')
		}
	}
}
