import { ApiProperty } from '@nestjs/swagger'

import { ContactFieldType } from '@/generated/client'

export class ContactFieldDefinitionDto {
	@ApiProperty({
		description: 'ID поля',
		example: 'uuid-string'
	})
	id: string

	@ApiProperty({
		description: 'Ключ поля (используется в API)',
		example: 'fullName'
	})
	key: string

	@ApiProperty({
		description: 'Название поля (отображается пользователю)',
		example: 'ФИО'
	})
	name: string

	@ApiProperty({
		description: 'Тип поля',
		enum: ContactFieldType,
		example: ContactFieldType.TEXT
	})
	fieldType: ContactFieldType

	@ApiProperty({
		description: 'Обязательное ли поле',
		example: false
	})
	isRequired: boolean

	@ApiProperty({
		description: 'Системное ли поле (нельзя удалить)',
		example: true
	})
	isSystem: boolean

	@ApiProperty({
		description: 'Видимо ли поле в таблице',
		example: true
	})
	isVisible: boolean

	@ApiProperty({
		description: 'Порядок сортировки в таблице',
		example: 0
	})
	sortOrder: number

	@ApiProperty({
		description: 'Ширина столбца в пикселях',
		example: 150
	})
	columnWidth: number

	@ApiProperty({
		description: 'Можно ли изменять размер столбца',
		example: true
	})
	isResizable: boolean

	@ApiProperty({
		description: 'Можно ли сортировать по этому полю',
		example: true
	})
	isSortable: boolean

	@ApiProperty({
		description: 'Дополнительные метаданные поля (JSON)',
		example: null,
		required: false
	})
	fieldMetadata?: any
}

export class GetContactFieldsResponseDto {
	@ApiProperty({
		description: 'Список полей контактов',
		type: [ContactFieldDefinitionDto]
	})
	fields: ContactFieldDefinitionDto[]
}
