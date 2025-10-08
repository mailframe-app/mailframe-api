import { Controller, Get, Query, Res } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger'
import type { Response } from 'express'

import { UnsubscribeQueryDto } from '../dtos/unsubscribe-query.dto'
import { UnsubscribeUseCase } from '../usecase/Unsubscribe.usecase'

@ApiTags('Рассылки / Трекинг')
@Controller('track')
export class UnsubscribeController {
	constructor(
		private readonly unsubscribeUseCase: UnsubscribeUseCase,
		private readonly config: ConfigService
	) {}

	@Get('u')
	@ApiOperation({
		summary: 'Отписка',
		description:
			'Отписывает контакт и фиксирует отписку в аналитике кампании (идемпотентно).'
	})
	@ApiQuery({
		name: 'l',
		required: true,
		description: 'ID EmailLog (UUID)',
		example: '550e8400-e29b-41d4-a716-446655440000'
	})
	@ApiQuery({
		name: 's',
		required: false,
		description: 'HMAC-подпись, если включена'
	})
	@ApiResponse({
		status: 302,
		description: 'Redirect (если задан TRACKING_UNSUBSCRIBE_REDIRECT_URL)',
		headers: {
			Location: {
				description: 'URL редиректа',
				schema: { type: 'string', format: 'uri' }
			}
		}
	})
	@ApiResponse({
		status: 200,
		description: 'HTML страница подтверждения отписки',
		content: { 'text/html': { schema: { type: 'string' } } }
	})
	async unsubscribe(
		@Query() query: UnsubscribeQueryDto,
		@Res() res: Response
	) {
		await this.unsubscribeUseCase.execute(query.l, query.s)

		const redirectUrl = (
			this.config.get<string>('TRACKING_UNSUBSCRIBE_REDIRECT_URL') || ''
		).trim()
		res.setHeader('Cache-Control', 'no-store')
		if (redirectUrl) {
			return res.redirect(302, redirectUrl)
		}

		const html = this.buildHtml()
		res.setHeader('Content-Type', 'text/html; charset=utf-8')
		return res.status(200).send(html)
	}

	private buildHtml(): string {
		return `<!DOCTYPE html>
<html lang="ru">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Вы отписались</title>
  <style>
    :root { color-scheme: light dark; }
    body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; background: #f6f7fb; color: #1f2937; }
    .wrap { min-height: 100vh; display: grid; place-items: center; padding: 24px; }
    .card { background: #fff; max-width: 520px; width: 100%; border-radius: 12px; padding: 28px; box-shadow: 0 10px 24px rgba(0,0,0,0.08); border: 1px solid #e5e7eb; }
    .title { font-size: 20px; font-weight: 700; margin: 0 0 8px; }
    .text { font-size: 14px; line-height: 1.6; margin: 0 0 16px; color: #4b5563; }
    .muted { font-size: 12px; color: #6b7280; }
    .ok { display: inline-flex; align-items: center; gap: 8px; color: #10b981; font-weight: 600; margin-bottom: 8px; }
    .ok svg { width: 18px; height: 18px; }
    @media (prefers-color-scheme: dark) {
      body { background: #0b0e14; color: #e5e7eb; }
      .card { background: #121826; border-color: #1f2937; box-shadow: 0 10px 24px rgba(0,0,0,0.45); }
      .text { color: #cbd5e1; }
      .muted { color: #94a3b8; }
    }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="card">
      <div class="ok">
        <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 22C6.477 22 2 17.523 2 12S6.477 2 12 2s10 4.477 10 10-4.477 10-10 10Zm-1.293-6.293 6-6-1.414-1.414L10.707 13.586 8.707 11.586l-1.414 1.414 3 3Z" fill="currentColor"/></svg>
        Вы отписались от рассылки
      </div>
      <p class="text">Мы больше не будем отправлять вам письма.</p>
      <p class="muted">Это окно можно закрыть.</p>
    </div>
  </div>
</body>
</html>`
	}
}
