import { Controller, Get, Query, Res } from '@nestjs/common'
import {
	ApiNotFoundResponse,
	ApiOkResponse,
	ApiOperation,
	ApiProduces,
	ApiQuery,
	ApiResponse,
	ApiTags
} from '@nestjs/swagger'
import type { Response } from 'express'

import { OpenPixelQueryDto } from '../dtos/open-pixel-query.dto'
import { TrackingImageService } from '../services/tracking-image.service'
import { OpenPixelUseCase } from '../usecase/OpenPixel.usecase'

@ApiTags('Рассылки / Трекинг')
@Controller('track')
export class OpenPixelController {
	constructor(
		private readonly openPixelUseCase: OpenPixelUseCase,
		private readonly trackingImageService: TrackingImageService
	) {}

	@Get('o.gif')
	@ApiOperation({
		summary: 'Трекинг открытия письма',
		description:
			'Фиксирует открытие письма по лог-записи. Идемпотентно, повторные запросы не увеличивают метрику.'
	})
	@ApiQuery({
		name: 'l',
		required: true,
		description: 'ID EmailLog (UUID)',
		example: '550e8400-e29b-41d4-a716-446655440000'
	})
	@ApiProduces('image/gif')
	@ApiOkResponse({
		description: '1x1 прозрачный GIF',
		content: {
			'image/gif': { schema: { type: 'string', format: 'binary' } }
		},
		headers: {
			'Cache-Control': {
				description: 'no-store, no-cache, must-revalidate, max-age=0',
				schema: { type: 'string' }
			},
			Pragma: { description: 'no-cache', schema: { type: 'string' } }
		}
	})
	@ApiNotFoundResponse({ description: 'Лог не найден' })
	@ApiResponse({ status: 200, description: 'OK' })
	async open(@Query() query: OpenPixelQueryDto, @Res() res: Response) {
		await this.openPixelUseCase.execute(query.l)

		res.setHeader('Content-Type', 'image/gif')
		res.setHeader(
			'Cache-Control',
			'no-store, no-cache, must-revalidate, max-age=0'
		)
		res.setHeader('Pragma', 'no-cache')
		res.status(200).send(this.trackingImageService.getOneByOneGif())
	}
}
