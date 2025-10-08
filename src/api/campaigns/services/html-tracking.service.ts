import { Injectable } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import * as crypto from 'crypto'

@Injectable()
export class HtmlTrackingService {
	constructor(private readonly config: ConfigService) {}

	public injectTracking(html: string, logId: string, host: string): string {
		let processed = this.rewriteLinks(html, logId, host)
		// Подставляем ссылку на отписку в плейсхолдер {{unsubscribe_url}}
		const unsubscribeUrl = this.buildUnsubscribeUrl(host, logId)
		processed = processed.replaceAll('{{unsubscribe_url}}', unsubscribeUrl)

		const footerTag = `<div style="text-align:center;margin-top:16px;"><a href="${unsubscribeUrl}" style="font-size:12px;color:#888;text-decoration:underline;">Отписаться от рассылки</a></div>`
		const pixelTag = `<img src="${host}/api/v1/track/o.gif?l=${encodeURIComponent(logId)}" width="1" height="1" style="display:none" />`
		if (processed.includes('</body>')) {
			return processed.replace(
				'</body>',
				`${footerTag}${pixelTag}</body>`
			)
		}
		return `${processed}${footerTag}${pixelTag}`
	}

	private rewriteLinks(html: string, logId: string, host: string): string {
		// Переписываем только http/https ссылки в href
		return html.replace(
			/href\s*=\s*"(https?:\/\/[^"\s]+)"/gi,
			(_m, url: string) => {
				const trackedBase = `${host}/api/v1/track/c?l=${encodeURIComponent(logId)}&u=${encodeURIComponent(url)}`
				const h = this.signClick(logId, url)
				const tracked = h
					? `${trackedBase}&s=${encodeURIComponent(h)}`
					: trackedBase
				return `href="${tracked}"`
			}
		)
	}

	private signClick(logId: string, url: string): string | null {
		const enabled =
			(
				this.config.get<string>('TRACKING_HMAC_ENABLED') || 'false'
			).toLowerCase() === 'true'
		if (!enabled) return null
		const secret = this.config.get<string>('TRACKING_HMAC_SECRET') || ''
		if (!secret) return null
		const algo =
			(this.config.get<string>('TRACKING_HMAC_ALGO') as
				| 'sha256'
				| 'sha512') || 'sha256'
		const data = `${logId}:${url}`
		return crypto.createHmac(algo, secret).update(data).digest('hex')
	}

	public buildUnsubscribeUrl(host: string, logId: string): string {
		const base = `${host}/api/v1/track/u?l=${encodeURIComponent(logId)}`
		const enabled =
			(
				this.config.get<string>('TRACKING_HMAC_ENABLED') || 'false'
			).toLowerCase() === 'true'
		if (!enabled) return base
		const secret = this.config.get<string>('TRACKING_HMAC_SECRET') || ''
		if (!secret) return base
		const algo =
			(this.config.get<string>('TRACKING_HMAC_ALGO') as
				| 'sha256'
				| 'sha512') || 'sha256'
		const sig = crypto
			.createHmac(algo, secret)
			.update(`${logId}:unsubscribe`)
			.digest('hex')
		return `${base}&s=${encodeURIComponent(sig)}`
	}
}
