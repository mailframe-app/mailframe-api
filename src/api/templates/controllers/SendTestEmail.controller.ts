import {
	Body,
	Controller,
	HttpCode,
	HttpStatus,
	Param,
	Post
} from '@nestjs/common'
import {
	ApiOperation,
	ApiResponse,
	ApiSecurity,
	ApiTags
} from '@nestjs/swagger'

import { COMMON_RESPONSES } from '@/core/constants/swagger'
import { Authorization, Authorized } from '@/core/decorators'
import { User } from '@/generated/client'

import { SendTestEmailDto, SendTestEmailResponseDto } from '../dtos'
import { SendTestEmailUseCase } from '../usecase/SendTestEmail.usecase'

@ApiTags('Шаблоны / Шаблоны писем')
@Controller('templates')
export class SendTestEmailController {
	constructor(private readonly sendTestEmailUseCase: SendTestEmailUseCase) {}

	@Post(':id/send-test')
	@HttpCode(HttpStatus.OK)
	@ApiOperation({
		summary: 'Отправка тестового письма',
		description:
			'Отправляет тестовое письмо с заменой переменных на указанные значения. Использует bodyHtml шаблона с подстановкой тестовых данных и значений по умолчанию'
	})
	@ApiResponse({
		status: 200,
		description: 'Тестовое письмо успешно отправлено',
		type: SendTestEmailResponseDto,
		content: {
			'application/json': {
				example: {
					success: true,
					message: 'Тестовое письмо успешно отправлено',
					sentAt: '2025-01-24T10:30:00Z'
				}
			}
		}
	})
	@ApiResponse({
		status: 400,
		description: 'Невалидные данные запроса',
		content: {
			'application/json': {
				example: {
					statusCode: 400,
					message: ['Почта некорректна'],
					error: 'Bad Request'
				}
			}
		}
	})
	@ApiResponse({
		status: 403,
		description: 'Нет доступа к шаблону',
		content: {
			'application/json': {
				example: {
					statusCode: 403,
					message: 'У вас нет доступа к этому шаблону',
					error: 'Forbidden'
				}
			}
		}
	})
	@ApiResponse({
		status: 404,
		description: 'Шаблон не найден',
		content: {
			'application/json': {
				example: {
					statusCode: 404,
					message: 'Шаблон не найден',
					error: 'Not Found'
				}
			}
		}
	})
	@ApiResponse({
		status: 500,
		description: 'Ошибка отправки письма',
		content: {
			'application/json': {
				example: {
					statusCode: 500,
					message:
						'Не удалось отправить тестовое письмо. Попробуйте еще раз.',
					error: 'Internal Server Error'
				}
			}
		}
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	async sendTestEmail(
		@Param('id') templateId: string,
		@Body() dto: SendTestEmailDto,
		@Authorized() user: User
	): Promise<SendTestEmailResponseDto> {
		return this.sendTestEmailUseCase.execute(templateId, dto, user.id)
	}
}
