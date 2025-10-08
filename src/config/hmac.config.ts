import { ConfigService } from '@nestjs/config'

export type TrackingHmacConfig = {
	enabled: boolean
	secret: string
	paramName: string
	algorithm: 'sha256' | 'sha512'
}

export function getTrackingHmacConfig(
	config: ConfigService
): TrackingHmacConfig {
	const enabled =
		(
			config.get<string>('TRACKING_HMAC_ENABLED') || 'false'
		).toLowerCase() === 'true'
	return {
		enabled,
		secret: config.get<string>('TRACKING_HMAC_SECRET') || '',
		paramName: config.get<string>('TRACKING_HMAC_PARAM') || 's',
		algorithm:
			(config.get<string>('TRACKING_HMAC_ALGO') as 'sha256' | 'sha512') ||
			'sha256'
	}
}
