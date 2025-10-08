import { ApiProperty } from '@nestjs/swagger'

import { ContactImportStatus } from '@/generated/client'

export class ImportStatusResponseDto {
	@ApiProperty({
		description: 'ID сессии импорта',
		example: 'clxnmopd6000008l4hy25b22r'
	})
	id: string

	@ApiProperty({
		description: 'Текущий статус импорта',
		enum: ContactImportStatus,
		example: ContactImportStatus.COMPLETED
	})
	status: ContactImportStatus

	@ApiProperty({
		description: 'Имя исходного файла',
		example: 'contacts.xlsx'
	})
	fileName: string

	@ApiProperty({
		description: 'Общее количество записей, найденных в файле',
		example: 100
	})
	totalRecords: number

	@ApiProperty({
		description: 'Количество успешно импортированных записей',
		example: 98
	})
	successRecords: number

	@ApiProperty({
		description: 'Количество записей, которые не удалось импортировать',
		example: 2
	})
	failedRecords: number

	@ApiProperty({
		description: 'Массив ошибок, возникших при импорте',
		example: [
			{
				line: 5,
				error: 'Неверный формат email'
			}
		]
	})
	errors: any

	@ApiProperty({ description: 'Дата создания сессии импорта' })
	createdAt: Date

	@ApiProperty({ description: 'Дата последнего обновления сессии импорта' })
	updatedAt: Date
}
