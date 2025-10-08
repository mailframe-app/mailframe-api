import { ApiProperty } from '@nestjs/swagger'

export class SessionResponse {
	@ApiProperty({
		description: 'Уникальный идентификатор',
		example: '550e8400-e29b-41d4-a716-446655440000'
	})
	public id: string

	@ApiProperty({
		description: 'IP адрес',
		example: '127.0.0.1'
	})
	public ip: string

	@ApiProperty({
		description: 'Дата и время создания сессии',
		example: '2024-02-19T12:34:56.789Z'
	})
	public createdAt: Date

	@ApiProperty({
		description: 'Страна, с которой произошла авторизация',
		example: 'United States'
	})
	public country: string

	@ApiProperty({
		description: 'Город, с которой произошла авторизация',
		example: 'New York'
	})
	public city: string

	@ApiProperty({
		description: 'Название браузера, использованного для авторизации',
		example: 'Chrome'
	})
	public browser: string

	@ApiProperty({
		description: 'Операционная система пользователя',
		example: 'Windows 10'
	})
	public os: string
}
