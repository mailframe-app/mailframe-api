import { ApiProperty } from '@nestjs/swagger'

import { ContactFieldType, ContactStatus } from '@/generated/client'

export class ContactGroupSummaryDto {
	@ApiProperty({ description: 'ID группы', example: 'group-uuid-1' })
	id: string

	@ApiProperty({ description: 'Название группы', example: 'VIP Клиенты' })
	name: string

	@ApiProperty({
		description: 'Цвет группы в UI',
		example: '#FF5733',
		nullable: true
	})
	color: string | null
}

export class ContactFieldResponseDto {
	@ApiProperty({ description: 'Ключ поля', example: 'fullName' })
	fieldKey: string

	@ApiProperty({ description: 'Название поля', example: 'ФИО' })
	fieldName: string

	@ApiProperty({ enum: ContactFieldType, example: ContactFieldType.TEXT })
	fieldType: ContactFieldType

	@ApiProperty({ description: 'Значение поля', example: 'Иван Иванов' })
	value: string | null
}

export class ContactResponseDto {
	@ApiProperty({ description: 'ID контакта', example: 'uuid-string' })
	id: string

	@ApiProperty({ example: 'ivan.ivanov@example.com' })
	email: string

	@ApiProperty({ enum: ContactStatus, example: ContactStatus.ACTIVE })
	status: ContactStatus

	@ApiProperty({ description: 'Рейтинг вовлеченности', example: 120 })
	engagementScore: number

	@ApiProperty({
		description: 'Дата последней активности',
		example: '2024-07-20T12:00:00.000Z',
		nullable: true
	})
	lastActivityAt: Date | null

	@ApiProperty({
		description: 'Дата создания',
		example: '2024-01-15T10:30:00Z'
	})
	createdAt: Date

	@ApiProperty({
		description: 'Дата последнего обновления',
		example: '2024-07-21T15:45:00.000Z'
	})
	updatedAt: Date

	@ApiProperty({ type: [ContactFieldResponseDto] })
	fields: ContactFieldResponseDto[]

	@ApiProperty({ type: [ContactGroupSummaryDto] })
	groups: ContactGroupSummaryDto[]
}

export class CreateContactResponseDto {
	@ApiProperty({ example: true })
	success: boolean

	@ApiProperty({ example: 'Контакт успешно создан' })
	message: string

	@ApiProperty({ type: ContactResponseDto })
	contact: ContactResponseDto
}
