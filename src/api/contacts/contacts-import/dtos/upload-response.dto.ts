import { ApiProperty } from '@nestjs/swagger'

export class UploadResponseDto {
	@ApiProperty({
		description: 'ID сессии импорта',
		example: 'clxnmopd6000008l4hy25b22r'
	})
	importId: string

	@ApiProperty({
		description: 'Заголовки, найденные в файле',
		example: ['Email', 'FirstName', 'LastName', 'Company']
	})
	headers: string[]
}
