import { ApiProperty } from '@nestjs/swagger'
import { IsNotEmpty, IsString, Length } from 'class-validator'

export class MfaVerificationRequest {
	@ApiProperty({
		description: 'Идентификатор пользователя, для которого проверяется MFA',
		example: 'clx......'
	})
	@IsNotEmpty()
	@IsString()
	userId: string

	@ApiProperty({
		description: '6-значный код MFA, отправленный пользователю',
		example: '123456',
		minLength: 6,
		maxLength: 6
	})
	@IsNotEmpty()
	@IsString()
	@Length(6, 6, { message: 'MFA код должен содержать ровно 6 цифр' })
	code: string
}

export class LoginMfaRequiredResponse {
	@ApiProperty({
		example: true,
		description: 'Указывает, что для завершения входа требуется MFA.'
	})
	mfaRequired: true

	@ApiProperty({
		example: 'Код двухфакторной аутентификации отправлен на ваш email.',
		description: 'Сообщение для пользователя.'
	})
	message: string

	@ApiProperty({
		example: 'clx......',
		description: 'Идентификатор пользователя, для которого требуется MFA.'
	})
	userId: string
}
