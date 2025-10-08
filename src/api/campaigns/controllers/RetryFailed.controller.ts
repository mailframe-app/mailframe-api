import { Controller, HttpCode, HttpStatus, Param, Post } from '@nestjs/common'
import {
	ApiForbiddenResponse,
	ApiOperation,
	ApiParam,
	ApiResponse,
	ApiSecurity,
	ApiTags
} from '@nestjs/swagger'

import { COMMON_RESPONSES } from '@/core/constants/swagger'
import { Authorization, Authorized } from '@/core/decorators'
import { User } from '@/generated/client'

import { RetryFailedUseCase } from '../usecase/RetryFailed.usecase'

@ApiTags('Кампании / Управление отправкой')
@Controller('campaigns')
export class RetryFailedController {
	constructor(private readonly retryFailedUseCase: RetryFailedUseCase) {}

	@Post(':id/retry-failed')
	@HttpCode(HttpStatus.OK)
	@ApiOperation({
		summary: 'Повторная отправка неудачных писем',
		description:
			'Переводит кампанию в статус QUEUED и ставит задачу повторной отправки только тех писем, которые имеют статус FAILED в логах отправки. Это позволяет повторить отправку только для адресатов, которым не удалось доставить письма в предыдущей попытке.'
	})
	@ApiParam({
		name: 'id',
		description: 'ID кампании для повторной отправки',
		type: String,
		example: '8579cab0-d9fd-4827-8085-abfcf0a53e4d'
	})
	@ApiResponse({
		status: 200,
		description: 'Задача повторной отправки успешно поставлена в очередь',
		content: {
			'application/json': {
				examples: {
					Ok: {
						value: {
							success: true,
							queued: true,
							campaignId: '8579cab0-d9fd-4827-8085-abfcf0a53e4d',
							failedCount: 25,
							previousStatus: 'SENT',
							status: 'QUEUED'
						}
					},
					NoFailedLogs: {
						summary: 'Нет неудачных отправок',
						value: {
							success: false,
							queued: false,
							campaignId: 'a1b2c3d4-e5f6-4827-8085-abfcf0a53e4d',
							failedCount: 0,
							message: 'Нет неудачных отправок для повторения'
						}
					}
				}
			}
		}
	})
	@ApiForbiddenResponse({
		description: 'Повторная отправка невозможна',
		content: {
			'application/json': {
				examples: {
					NoFailedLogs: {
						summary: 'Нет неудачных отправок',
						value: {
							statusCode: 403,
							message: 'Нет FAILED логов для повторной отправки',
							error: 'Forbidden'
						}
					},
					WrongStatus: {
						summary: 'Кампания в процессе отправки',
						value: {
							statusCode: 403,
							message:
								'Кампания уже находится в процессе отправки (статус SENDING)',
							error: 'Forbidden'
						}
					},
					NoAccess: {
						summary: 'Нет доступа к кампании',
						value: {
							statusCode: 403,
							message: 'Нет доступа к кампании',
							error: 'Forbidden'
						}
					}
				}
			}
		}
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	async retry(@Param('id') id: string, @Authorized() user: User) {
		return this.retryFailedUseCase.execute(id, user.id)
	}
}
