import { ApiProperty } from '@nestjs/swagger'

import { UserRole } from '@/generated/client'

export class ProfileResponse {
	@ApiProperty({
		description: 'Идентификатор пользователя',
		example: '550e8400-e29b-41d4-a716-446655440000'
	})
	public id: string

	@ApiProperty({
		description: 'Имя пользователя',
		example: 'John Doe'
	})
	public displayName: string

	@ApiProperty({
		description: 'Email пользователя',
		example: 'john.doe@example.com'
	})
	public email: string

	@ApiProperty({
		description: 'Ключ в хранилище для аватара пользователя',
		example: 'UCSOW2TFUGL34ZWCOZSAHDFU4W'
	})
	public avatar: string

	@ApiProperty({
		description: 'Роль пользователя',
		example: 'REGULAR'
	})
	public role: UserRole

	@ApiProperty({
		description: 'Город пользователя',
		example: 'Москва'
	})
	public city: string

	@ApiProperty({
		description: 'Организация пользователя',
		example: 'ООО "Рога и копыта"'
	})
	public organization: string

	@ApiProperty({
		description: 'Дата рождения пользователя',
		example: '1990-01-01'
	})
	public birthDate: string

	@ApiProperty({
		description: 'Указывает, показывается ли onboarding пользователю',
		example: true
	})
	public isOnboardingCompleted: boolean

	@ApiProperty({
		description: 'Название темы из CONSTA',
		example: 'presetGpnDefault'
	})
	public theme: string

	@ApiProperty({
		description: 'Часовой пояс пользователя',
		example: 'Europe/Moscow'
	})
	public timezone: string

	@ApiProperty({
		description: 'Указывает, верифицирован ли email пользователя',
		example: true
	})
	public isEmailVerified: boolean
}
