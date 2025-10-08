import {
	Controller,
	HttpCode,
	HttpStatus,
	Post,
	UploadedFile,
	UseInterceptors
} from '@nestjs/common'
import { FileInterceptor } from '@nestjs/platform-express'
import {
	ApiBadRequestResponse,
	ApiBody,
	ApiConsumes,
	ApiOkResponse,
	ApiOperation,
	ApiResponse,
	ApiSecurity,
	ApiTags
} from '@nestjs/swagger'

import { COMMON_RESPONSES } from '@/core/constants/swagger'
import { Authorization, Authorized } from '@/core/decorators'
import { User } from '@/generated/client'

import { SuccessResponse } from '../dtos'
import { UploadAvatarUsecase } from '../usecase/UploadAvatar/UploadAvatar.usecase'

@ApiTags('Профиль пользователя')
@Controller('profile')
export class AvatarController {
	constructor(private readonly uploadAvatarUsecase: UploadAvatarUsecase) {}

	@ApiOperation({
		summary: 'Загрузить аватар',
		description: `
**Назначение:** Загружает новый аватар для пользователя.

**Поддерживаемые форматы:**
- PNG, JPG, JPEG, WEBP
- Максимальный размер: 5 МБ

**Процесс:**
- Валидация файла
- Загрузка в облачное хранилище
- Обновление профиля пользователя
- Удаление предыдущего аватара

**Результат:**
- Новый URL аватара
- Автоматическое отображение в интерфейсе
`
	})
	@ApiConsumes('multipart/form-data')
	@ApiBody({
		description: 'Файл аватара для загрузки',
		schema: {
			type: 'object',
			properties: {
				file: {
					type: 'string',
					format: 'binary',
					description: 'Файл изображения (PNG, JPG, WEBP, до 5МБ)'
				}
			},
			required: ['file']
		}
	})
	@ApiOkResponse({
		description: 'Аватар успешно загружен',
		type: SuccessResponse,
		content: {
			'application/json': {
				example: {
					status: 'success',
					message:
						'Аватар успешно загружен, https://cdn.example.com/avatars/user123/avatar.jpg'
				}
			}
		}
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiBadRequestResponse({
		description: 'Ошибки валидации файла',
		content: {
			'application/json': {
				examples: {
					'Неподдерживаемый формат': {
						value: {
							statusCode: 400,
							message:
								'Неподдерживаемый формат файла. Разрешены только PNG, JPG, JPEG и WEBP',
							error: 'Bad Request'
						}
					},
					'Превышен размер': {
						value: {
							statusCode: 400,
							message:
								'Размер файла превышает максимально допустимый (5MB)',
							error: 'Bad Request'
						}
					},
					'Пользователь не найден': {
						value: {
							statusCode: 400,
							message: 'Пользователь не найден',
							error: 'Bad Request'
						}
					},
					'Ошибка загрузки': {
						value: {
							statusCode: 400,
							message: 'Не удалось загрузить аватар',
							error: 'Bad Request'
						}
					}
				}
			}
		}
	})
	@ApiSecurity('X-Session-Token')
	@Authorization()
	@Post('avatar')
	@UseInterceptors(FileInterceptor('file'))
	@HttpCode(HttpStatus.OK)
	async uploadAvatar(
		@Authorized() user: User,
		@UploadedFile() file: Express.Multer.File
	) {
		return this.uploadAvatarUsecase.execute(user.id, file)
	}
}
