import { Controller, Get, Query, Res } from '@nestjs/common'
import {
	ApiBadRequestResponse,
	ApiFoundResponse,
	ApiNotFoundResponse,
	ApiOperation,
	ApiQuery,
	ApiResponse,
	ApiTags
} from '@nestjs/swagger'
import type { Response } from 'express'

import { ClickRedirectQueryDto } from '../dtos/click-redirect-query.dto'
import { ClickRedirectUseCase } from '../usecase/ClickRedirect.usecase'

@ApiTags('Рассылки / Трекинг')
@Controller('track')
export class ClickRedirectController {
	constructor(private readonly clickRedirectUseCase: ClickRedirectUseCase) {}

	@Get('c')
	@ApiOperation({
		summary: 'Трекинг клика (редирект)',
		description:
			'Фиксирует клик по ссылке и перенаправляет на исходный URL. Идемпотентно: повторные переходы не увеличивают метрику. При включённом HMAC проверяется подпись параметров.'
	})
	@ApiQuery({
		name: 'l',
		required: true,
		description: 'ID EmailLog (UUID)',
		example: '550e8400-e29b-41d4-a716-446655440000'
	})
	@ApiQuery({
		name: 'u',
		required: true,
		description: 'Исходный URL для редиректа (http/https)',
		example: 'https://example.com?utm=1'
	})
	@ApiQuery({
		name: 's',
		required: false,
		description: 'HMAC-подпись, если включена'
	})
	@ApiFoundResponse({
		description: '302 Redirect на исходный URL',
		headers: {
			'Cache-Control': {
				description: 'no-store, no-cache, must-revalidate, max-age=0',
				schema: { type: 'string' }
			},
			Pragma: { description: 'no-cache', schema: { type: 'string' } },
			Location: {
				description: 'Целевой URL редиректа',
				schema: { type: 'string', format: 'uri' }
			}
		}
	})
	@ApiBadRequestResponse({
		description: 'Некорректные параметры',
		content: {
			'application/json': {
				examples: {
					InvalidUrl: {
						value: {
							statusCode: 400,
							message: 'u must be a URL with http/https',
							error: 'Bad Request'
						}
					},
					InvalidSignature: {
						value: {
							statusCode: 400,
							message: 'Invalid signature',
							error: 'Bad Request'
						}
					}
				}
			}
		}
	})
	@ApiNotFoundResponse({ description: 'Лог не найден' })
	@ApiResponse({
		status: 200,
		description: 'OK (для Swagger UI, фактически 302)'
	})
	async redirect(
		@Query() query: ClickRedirectQueryDto,
		@Res() res: Response
	) {
		const target = await this.clickRedirectUseCase.execute(
			query.l,
			query.u,
			query.s
		)

		res.setHeader(
			'Cache-Control',
			'no-store, no-cache, must-revalidate, max-age=0'
		)
		res.setHeader('Pragma', 'no-cache')
		res.redirect(302, target)
	}
}
