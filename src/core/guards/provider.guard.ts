import {
	type CanActivate,
	type ExecutionContext,
	Injectable,
	NotFoundException
} from '@nestjs/common'
import { Request } from 'express'

import { AllowedProvider } from '@/api/oauth/interfaces'
import { OAuthService } from '@/api/oauth/oauth.service'

@Injectable()
export class ProviderGuard implements CanActivate {
	public constructor(private readonly oauthService: OAuthService) {}

	public canActivate(context: ExecutionContext) {
		const request = context.switchToHttp().getRequest<Request>()

		const provider = request.params.provider

		const validProviders = ['google', 'yandex']
		const isValidProvider = validProviders.includes(provider)

		if (!isValidProvider) {
			throw new NotFoundException(
				`Провайдер "${provider}" не поддерживается`
			)
		}

		const providerInstance = this.oauthService.findService(
			provider as AllowedProvider
		)

		if (!providerInstance) {
			throw new NotFoundException(`Провайдер "${provider}" не найден`)
		}

		return true
	}
}
