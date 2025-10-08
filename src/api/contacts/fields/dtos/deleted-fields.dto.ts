import { ApiProperty } from '@nestjs/swagger'

import { ContactFieldType } from '@/generated/client'

export class DeletedFieldDto {
	@ApiProperty({
		description: 'ID удаленного поля',
		example: 'clx1234567890abcdef'
	})
	id: string

	@ApiProperty({
		description: 'Название поля',
		example: 'Статус клиента'
	})
	name: string

	@ApiProperty({
		description: 'Ключ поля',
		example: 'clientStatus'
	})
	key: string

	@ApiProperty({
		description: 'Тип поля',
		enum: ContactFieldType,
		example: ContactFieldType.SELECT
	})
	fieldType: ContactFieldType

	@ApiProperty({
		description: 'Обязательное поле',
		example: false
	})
	isRequired: boolean

	@ApiProperty({
		description: 'Системное поле',
		example: false
	})
	isSystem: boolean

	@ApiProperty({
		description: 'Порядок сортировки (на момент удаления)',
		example: 5
	})
	sortOrder: number

	@ApiProperty({
		description: 'Ширина колонки',
		example: 150
	})
	columnWidth: number

	@ApiProperty({
		description: 'Метаданные поля',
		example: { options: [{ value: 'lead', label: 'Лид' }] }
	})
	fieldMetadata: any

	@ApiProperty({
		description: 'Дата удаления',
		example: '2024-01-15T10:30:00Z'
	})
	deletedAt: Date

	@ApiProperty({
		description: 'Дата создания поля',
		example: '2024-01-10T14:20:00Z'
	})
	createdAt: Date
}

export class GetDeletedFieldsResponseDto {
	@ApiProperty({
		description: 'Статус операции',
		example: true
	})
	success: boolean

	@ApiProperty({
		description: 'Список удаленных полей',
		type: [DeletedFieldDto]
	})
	deletedFields: DeletedFieldDto[]
}

export class RestoreFieldResponseDto {
	@ApiProperty({
		description: 'Статус операции',
		example: true
	})
	success: boolean

	@ApiProperty({
		description: 'Сообщение о результате',
		example: 'Поле "Статус клиента" успешно восстановлено'
	})
	message: string

	@ApiProperty({
		description: 'Восстановленное поле'
	})
	field: {
		id: string
		name: string
		key: string
		fieldType: ContactFieldType
		isRequired: boolean
		isVisible: boolean
		sortOrder: number
		columnWidth: number
		isSystem: boolean
		fieldMetadata: any
	}
}

export class PermanentDeleteFieldResponseDto {
	@ApiProperty({ example: true })
	success: boolean

	@ApiProperty({
		example: 'Поле "Статус клиента" окончательно удалено из системы'
	})
	message: string

	@ApiProperty({ example: 'field-uuid' })
	deletedFieldId: string

	@ApiProperty({
		example: 42,
		description: 'Количество удаленных записей данных'
	})
	deletedDataCount: number
}
