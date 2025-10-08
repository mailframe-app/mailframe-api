import { Controller, Post, UploadedFile, UseInterceptors } from '@nestjs/common'
import { FileInterceptor } from '@nestjs/platform-express'
import {
	ApiBody,
	ApiConsumes,
	ApiOperation,
	ApiResponse,
	ApiSecurity,
	ApiTags
} from '@nestjs/swagger'

import { Authorization, Authorized } from '@/core/decorators'
import type { User } from '@/generated/client'

import { UploadResponseDto } from '../dtos'
import { UploadFileUsecase } from '../usecase'

@ApiTags('Контакты / Импорт')
@Controller('contacts/import')
export class UploadController {
	constructor(private readonly uploadFileUsecase: UploadFileUsecase) {}

	@Post('upload')
	@ApiOperation({
		summary: 'Загрузка файла для импорта',
		description:
			'Загружает файл CSV или Excel для последующего импорта контактов'
	})
	@ApiConsumes('multipart/form-data')
	@ApiBody({
		description: 'Файл контактов в формате CSV или Excel',
		schema: {
			type: 'object',
			properties: {
				file: {
					type: 'string',
					format: 'binary',
					description: 'Файл с контактами (CSV или Excel)'
				}
			}
		}
	})
	@ApiResponse({
		status: 200,
		description: 'Файл успешно загружен',
		type: UploadResponseDto
	})
	@ApiSecurity('X-Session-Token')
	@UseInterceptors(FileInterceptor('file'))
	@Authorization()
	upload(
		@UploadedFile() file: Express.Multer.File,
		@Authorized() user: User
	): Promise<UploadResponseDto> {
		return this.uploadFileUsecase.execute(user.id, file)
	}
}
