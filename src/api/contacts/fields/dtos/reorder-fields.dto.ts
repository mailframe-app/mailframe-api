import { ApiProperty } from '@nestjs/swagger'
import { ArrayNotEmpty, IsArray, IsString } from 'class-validator'

export class ReorderFieldsDto {
	@ApiProperty({
		description: 'Массив ID полей в новом порядке сортировки',
		example: [
			'field-email-uuid',
			'field-fullname-uuid',
			'field-department-uuid',
			'field-city-uuid'
		],
		type: [String]
	})
	@IsArray({ message: 'fieldIds должен быть массивом' })
	@ArrayNotEmpty({ message: 'Список полей не может быть пустым' })
	@IsString({ each: true, message: 'Каждый ID поля должен быть строкой' })
	fieldIds: string[]
}

export class ReorderedFieldDto {
	@ApiProperty({ example: 'field-uuid', description: 'ID поля' })
	id: string

	@ApiProperty({ example: 'Email', description: 'Название поля' })
	name: string

	@ApiProperty({ example: 'email', description: 'Ключ поля' })
	key: string

	@ApiProperty({ example: 0, description: 'Новый порядок сортировки' })
	sortOrder: number
}

export class ReorderFieldsResponseDto {
	@ApiProperty({ example: true })
	success: boolean

	@ApiProperty({ example: 'Порядок 4 полей успешно обновлен' })
	message: string

	@ApiProperty({
		type: [ReorderedFieldDto],
		description: 'Список полей с обновленным порядком'
	})
	reorderedFields: ReorderedFieldDto[]
}
