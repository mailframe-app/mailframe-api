import { ApiProperty } from '@nestjs/swagger'

export class FolderTreeResponseDto {
	@ApiProperty({
		description: 'Уникальный идентификатор папки',
		example: 'folder-1-uuid'
	})
	id: string

	@ApiProperty({
		description: 'Имя папки',
		example: 'Документы'
	})
	name: string

	@ApiProperty({
		description: 'Массив дочерних папок (рекурсивная структура)',
		type: () => [FolderTreeResponseDto]
	})
	children: FolderTreeResponseDto[]

	constructor(id: string, name: string, children: FolderTreeResponseDto[]) {
		this.id = id
		this.name = name
		this.children = children
	}
}
