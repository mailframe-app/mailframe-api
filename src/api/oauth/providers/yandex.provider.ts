import { Injectable } from '@nestjs/common'

import { BaseService } from '../base/base.service'
import {
	AllowedProvider,
	type BaseUserInfo,
	type ProviderOptions,
	type YandexProfile
} from '../interfaces'

@Injectable()
export class YandexProvider extends BaseService {
	public constructor(options: ProviderOptions) {
		super({
			name: AllowedProvider.YANDEX,
			authorizeUrl: 'https://oauth.yandex.ru/authorize',
			accessUrl: 'https://oauth.yandex.ru/token',
			profileUrl: 'https://login.yandex.ru/info?format=json',
			scopes: options.scopes,
			clientId: options.clientId,
			clientSecret: options.clientSecret
		})
	}

	public extractUserInfo(
		data: YandexProfile,
		accessToken?: string
	): BaseUserInfo {
		console.log('YANDEX: ', data)
		return super.extractUserInfo(
			{
				id: data.id,
				name:
					data.display_name ||
					data.real_name ||
					`${data.first_name || ''} ${data.last_name || ''}`.trim() ||
					data.login,
				email:
					data.default_email ||
					(data.emails && data.emails.length > 0
						? data.emails[0]
						: ''),
				avatar: data.default_avatar_id
					? `https://avatars.yandex.net/get-yapic/${data.default_avatar_id}/islands-200`
					: ''
			},
			accessToken
		)
	}
}
