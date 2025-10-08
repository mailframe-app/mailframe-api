import {
	Body,
	Controller,
	Delete,
	Get,
	HttpCode,
	HttpStatus,
	Param,
	Patch,
	Post
} from '@nestjs/common'
import {
	ApiBadRequestResponse,
	ApiCreatedResponse,
	ApiNotFoundResponse,
	ApiOkResponse,
	ApiOperation,
	ApiParam,
	ApiResponse,
	ApiSecurity,
	ApiTags
} from '@nestjs/swagger'

import { COMMON_RESPONSES } from '@/core/constants/swagger'
import { Authorization, Authorized } from '@/core/decorators'
import { User } from '@/generated/client'

import {
	SmtpSettingsDto,
	SmtpSettingsResponse,
	TestSmtpRequestDto,
	TestSmtpResponseDto,
	UpdateSmtpSettingsDto
} from '../dtos'
import { CreateSmtpSettingsUsecase } from '../usecase/CreateSmtpSettings.usecase'
import { DeleteSmtpSettingsUsecase } from '../usecase/DeleteSmtpSettings.usecase'
import { GetSmtpSettingsUsecase } from '../usecase/GetSmtpSettings.usecase'
import { TestSmtpSettingsUsecase } from '../usecase/TestSmtpSettings.usecase'
import { UpdateSmtpSettingsUsecase } from '../usecase/UpdateSmtpSettings.usecase'

@ApiTags('Настройки SMTP')
@Controller('settings/smtp')
export class SmtpSettingsController {
	constructor(
		private readonly getSmtpSettingsUsecase: GetSmtpSettingsUsecase,
		private readonly createSmtpSettingsUsecase: CreateSmtpSettingsUsecase,
		private readonly updateSmtpSettingsUsecase: UpdateSmtpSettingsUsecase,
		private readonly deleteSmtpSettingsUsecase: DeleteSmtpSettingsUsecase,
		private readonly testSmtpSettingsUsecase: TestSmtpSettingsUsecase
	) {}

	@ApiOperation({
		summary: 'Получить настройки SMTP',
		description: `
**Назначение:** Возвращает список настроек SMTP пользователя.

**Использование:**
- Для отображения настроек почтовых серверов
- Пароли скрыты в целях безопасности

**Результат:**
- Список всех SMTP конфигураций пользователя
- Безопасный формат без открытых паролей
`
	})
	@ApiOkResponse({
		description: 'Список настроек SMTP',
		type: [SmtpSettingsResponse],
		content: {
			'application/json': {
				example: [
					{
						id: '550e8400-e29b-41d4-a716-446655440000',
						smtpHost: 'smtp.gmail.com',
						smtpPort: 587,
						smtpSecure: true,
						smtpUser: 'user@gmail.com',
						smtpPassword: '[MASKED]',
						smtpFromEmail: 'noreply@example.com',
						smtpFromName: 'Example Company',
						isDefault: true,
						userId: '550e8400-e29b-41d4-a716-446655440000',
						createdAt: '2024-01-15T10:30:45.123Z',
						updatedAt: '2024-02-20T14:22:33.456Z'
					}
				]
			}
		}
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	@Get()
	async getSmtpSettings(@Authorized() user: User) {
		return this.getSmtpSettingsUsecase.execute(user.id)
	}

	@ApiOperation({
		summary: 'Создать настройки SMTP',
		description: `
**Назначение:** Создает новую конфигурацию SMTP сервера.

**Возможности:**
- Настройка любого SMTP сервера
- Автоматическое шифрование паролей
- Установка настроек по умолчанию

**Требования:**
- Валидные данные SMTP сервера
- Корректный email отправителя

**Результат:**
- Созданная конфигурация SMTP
- Пароль скрыт в ответе
`
	})
	@ApiCreatedResponse({
		description: 'Созданные настройки SMTP',
		type: SmtpSettingsResponse,
		content: {
			'application/json': {
				example: {
					id: '550e8400-e29b-41d4-a716-446655440000',
					smtpHost: 'smtp.gmail.com',
					smtpPort: 587,
					smtpSecure: true,
					smtpUser: 'user@gmail.com',
					smtpPassword: '[MASKED]',
					smtpFromEmail: 'noreply@example.com',
					smtpFromName: 'Example Company',
					isDefault: true,
					userId: '550e8400-e29b-41d4-a716-446655440000',
					createdAt: '2024-06-15T10:30:45.123Z',
					updatedAt: '2024-06-15T10:30:45.123Z'
				}
			}
		}
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiBadRequestResponse({
		description: 'Некорректные данные запроса',
		content: {
			'application/json': {
				examples: {
					'Некорректный хост': {
						value: {
							statusCode: 400,
							message: ['SMTP хост не может быть пустым'],
							error: 'Bad Request'
						}
					},
					'Некорректный порт': {
						value: {
							statusCode: 400,
							message: ['SMTP порт должен быть больше 0'],
							error: 'Bad Request'
						}
					},
					'Некорректный email': {
						value: {
							statusCode: 400,
							message: ['Некорректный формат email отправителя'],
							error: 'Bad Request'
						}
					}
				}
			}
		}
	})
	@ApiSecurity('X-Session-Token')
	@Authorization()
	@Post()
	@HttpCode(HttpStatus.CREATED)
	async createSmtpSettings(
		@Authorized() user: User,
		@Body() dto: SmtpSettingsDto
	) {
		return this.createSmtpSettingsUsecase.execute(user.id, dto)
	}

	@ApiOperation({
		summary: 'Обновить настройки SMTP',
		description: `
**Назначение:** Изменяет существующие настройки SMTP сервера.

**Возможности:**
- Обновление любых параметров сервера
- Изменение настроек по умолчанию
- Безопасное обновление паролей

**Ограничения:**
- Можно изменять только свои настройки

**Результат:**
- Обновленная конфигурация SMTP
- Пароль скрыт в ответе
`
	})
	@ApiOkResponse({
		description: 'Обновленные настройки SMTP',
		type: SmtpSettingsResponse,
		content: {
			'application/json': {
				example: {
					id: '550e8400-e29b-41d4-a716-446655440000',
					smtpHost: 'smtp.updated-example.com',
					smtpPort: 587,
					smtpSecure: true,
					smtpUser: 'updated-user@example.com',
					smtpPassword: '[MASKED]',
					smtpFromEmail: 'updated-noreply@example.com',
					smtpFromName: 'Updated Company',
					isDefault: true,
					userId: '550e8400-e29b-41d4-a716-446655440000',
					createdAt: '2024-01-15T10:30:45.123Z',
					updatedAt: '2024-06-15T12:45:30.789Z'
				}
			}
		}
	})
	@ApiNotFoundResponse({
		description: 'Настройки SMTP не найдены',
		content: {
			'application/json': {
				example: {
					statusCode: 404,
					message: 'Настройки SMTP не найдены',
					error: 'Not Found'
				}
			}
		}
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiBadRequestResponse({
		description: 'Некорректные данные запроса',
		content: {
			'application/json': {
				examples: {
					'Некорректный хост': {
						value: {
							statusCode: 400,
							message: ['SMTP хост не может быть пустым'],
							error: 'Bad Request'
						}
					},
					'Некорректный порт': {
						value: {
							statusCode: 400,
							message: ['SMTP порт должен быть больше 0'],
							error: 'Bad Request'
						}
					},
					'Некорректный email': {
						value: {
							statusCode: 400,
							message: ['Некорректный формат email отправителя'],
							error: 'Bad Request'
						}
					}
				}
			}
		}
	})
	@ApiParam({
		name: 'id',
		description: 'Идентификатор настроек SMTP',
		type: String
	})
	@ApiSecurity('X-Session-Token')
	@Authorization()
	@Patch(':id')
	async updateSmtpSettings(
		@Authorized() user: User,
		@Param('id') id: string,
		@Body() dto: UpdateSmtpSettingsDto
	) {
		return this.updateSmtpSettingsUsecase.execute(user.id, id, dto)
	}

	@ApiOperation({
		summary: 'Удалить настройки SMTP',
		description: `
**Назначение:** Удаляет конфигурацию SMTP сервера.

**Ограничения:**
- Можно удалять только свои настройки

**Важно:**
- Убедитесь, что настройки не используются в активных процессах
- Операция необратима

**Результат:**
- Подтверждение успешного удаления
`
	})
	@ApiOkResponse({
		description: 'Настройки SMTP успешно удалены',
		schema: {
			type: 'object',
			properties: {
				success: {
					type: 'boolean',
					example: true
				}
			}
		}
	})
	@ApiNotFoundResponse({
		description: 'Настройки SMTP не найдены',
		content: {
			'application/json': {
				example: {
					statusCode: 404,
					message: 'Настройки SMTP не найдены',
					error: 'Not Found'
				}
			}
		}
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiParam({
		name: 'id',
		description: 'Идентификатор настроек SMTP',
		type: String
	})
	@ApiSecurity('X-Session-Token')
	@Authorization()
	@Delete(':id')
	async deleteSmtpSettings(
		@Authorized() user: User,
		@Param('id') id: string
	) {
		return this.deleteSmtpSettingsUsecase.execute(user.id, id)
	}

	@ApiOperation({
		summary: 'Тестирование настроек SMTP',
		description: `
**Назначение:** Проверяет подключение к SMTP серверу.

**Варианты использования:**
1. Тест существующих настроек по ID
2. Тест новых настроек без сохранения

**Результат:**
- Статус подключения к серверу
- Сообщения об ошибках (если есть)
- Детали соединения

**Примечание:**
- Результат тестирования сохраняется в настройках
`
	})
	@ApiOkResponse({
		description: 'Результат тестирования SMTP настроек',
		type: TestSmtpResponseDto,
		content: {
			'application/json': {
				examples: {
					'Успешное подключение': {
						value: {
							success: true,
							message:
								'Соединение с SMTP сервером успешно установлено',
							details: true
						}
					},
					'Ошибка подключения': {
						value: {
							success: false,
							message: 'Не удалось подключиться к SMTP серверу',
							error: 'Connection refused',
							details: {
								code: 'ECONNREFUSED',
								command: 'CONN'
							}
						}
					}
				}
			}
		}
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiNotFoundResponse({
		description: 'Настройки SMTP не найдены',
		content: {
			'application/json': {
				examples: {
					'Настройки не найдены': {
						value: {
							statusCode: 404,
							message: 'Настройки SMTP не найдены',
							error: 'Not Found'
						}
					},
					'Отсутствуют параметры': {
						value: {
							statusCode: 404,
							message:
								'Необходимо указать ID настроек или предоставить тестовые настройки',
							error: 'Not Found'
						}
					}
				}
			}
		}
	})
	@ApiBadRequestResponse({
		description: 'Некорректные данные запроса',
		content: {
			'application/json': {
				example: {
					statusCode: 400,
					message: ['Некорректный формат UUID'],
					error: 'Bad Request'
				}
			}
		}
	})
	@ApiSecurity('X-Session-Token')
	@Authorization()
	@Post('test')
	@HttpCode(HttpStatus.OK)
	async testSmtpSettings(
		@Authorized() user: User,
		@Body() dto: TestSmtpRequestDto
	) {
		return this.testSmtpSettingsUsecase.execute(
			user.id,
			dto.settingsId,
			dto.testSettings
		)
	}
}
