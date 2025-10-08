import {
	Body,
	Controller,
	Delete,
	Get,
	HttpCode,
	HttpStatus,
	Param,
	Patch,
	Post,
	ValidationPipe
} from '@nestjs/common'
import {
	ApiBody,
	ApiCreatedResponse,
	ApiNoContentResponse,
	ApiOkResponse,
	ApiOperation,
	ApiParam,
	ApiResponse,
	ApiSecurity,
	ApiTags
} from '@nestjs/swagger'

import { COMMON_RESPONSES } from '@/core/constants/swagger'
import { Authorization, Authorized } from '@/core/decorators'
import { PrismaService } from '@/core/prisma/prisma.service'
import { User } from '@/generated/client'

import {
	CreateFolderDto,
	FolderResponseDto,
	FolderTreeResponseDto,
	MoveFolderDto,
	UpdateFolderDto
} from '../../dtos'
import {
	CreateFolderUsecase,
	DeleteFolderUsecase,
	GetFolderTreeUsecase,
	MoveFolderUsecase,
	RenameFolderUsecase
} from '../../usecase/folder'
import { mapToFolderResponse } from '../../utils/folder-mapper.util'

@ApiTags('Файловый менеджер / Папки')
@Controller('storage/folders')
export class FolderController {
	constructor(
		private readonly prisma: PrismaService,
		private readonly getFolderTreeUsecase: GetFolderTreeUsecase,
		private readonly createFolderUsecase: CreateFolderUsecase,
		private readonly renameFolderUsecase: RenameFolderUsecase,
		private readonly moveFolderUsecase: MoveFolderUsecase,
		private readonly deleteFolderUsecase: DeleteFolderUsecase
	) {}

	@Get('')
	@HttpCode(HttpStatus.OK)
	@ApiOperation({
		summary: 'Получить дерево папок',
		description: `
**Назначение:** Возвращает полную иерархию папок пользователя в виде дерева.

**Использование:**
- Для отображения навигации по папкам
- Для построения диалогов выбора папки

**Результат:**
- Иерархическая структура всех папок
- Каждая папка содержит массив дочерних папок
`
	})
	@ApiOkResponse({
		description: 'Дерево папок успешно получено.',
		type: [FolderTreeResponseDto]
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	async getTree(@Authorized() user: User): Promise<FolderTreeResponseDto[]> {
		return this.getFolderTreeUsecase.execute(user)
	}

	@Post()
	@HttpCode(HttpStatus.CREATED)
	@ApiOperation({
		summary: 'Создать новую папку',
		description: `
**Назначение:** Создает новую папку в указанном расположении.

**Возможности:**
- Создание папки в корне (без parentId)
- Создание вложенной папки (с parentId)

**Ограничения:**
- Имя папки должно быть уникальным в папке
- Родительская папка должна существовать
`
	})
	@ApiBody({ type: CreateFolderDto })
	@ApiCreatedResponse({
		description: 'Папка успешно создана.',
		type: FolderResponseDto
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	async createFolder(
		@Authorized() user: User,
		@Body(ValidationPipe) payload: CreateFolderDto
	): Promise<FolderResponseDto> {
		const folder = await this.createFolderUsecase.execute(user.id, payload)
		return mapToFolderResponse(folder, 0)
	}

	@Patch(':folderId/rename')
	@HttpCode(HttpStatus.OK)
	@ApiOperation({
		summary: 'Переименовать папку',
		description: `
**Назначение:** Изменяет имя существующей папки.

**Ограничения:**
- Новое имя должно быть уникальным в папке
- Можно переименовывать только свои папки

**Результат:**
- Обновленная информация о папке
`
	})
	@ApiParam({
		name: 'folderId',
		description: 'ID папки для переименования',
		example: 'clx123...'
	})
	@ApiBody({ type: UpdateFolderDto })
	@ApiOkResponse({
		description: 'Папка успешно переименована.',
		type: FolderResponseDto
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	async renameFolder(
		@Authorized() user: User,
		@Param('folderId') folderId: string,
		@Body(ValidationPipe) payload: UpdateFolderDto
	): Promise<FolderResponseDto> {
		const folder = await this.renameFolderUsecase.execute(
			user.id,
			folderId,
			payload
		)
		const filesCount = await this.prisma.storageFile.count({
			where: { folderId: folder.id, userId: user.id }
		})
		return mapToFolderResponse(folder, filesCount)
	}

	@Patch(':folderId/move')
	@HttpCode(HttpStatus.OK)
	@ApiOperation({
		summary: 'Переместить папку',
		description: `
**Назначение:** Перемещает папку в другое расположение.

**Возможности:**
- Перемещение в другую папку
- Перемещение в корень

**Ограничения:**
- Нельзя переместить папку в саму себя
- Нельзя переместить в дочернюю папку
- Имя должно быть уникальным в целевом расположении
`
	})
	@ApiParam({
		name: 'folderId',
		description: 'ID папки для перемещения',
		example: 'clx123...'
	})
	@ApiBody({ type: MoveFolderDto })
	@ApiOkResponse({
		description: 'Папка успешно перемещена.',
		type: FolderResponseDto
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	async moveFolder(
		@Authorized() user: User,
		@Param('folderId') folderId: string,
		@Body(ValidationPipe) payload: MoveFolderDto
	): Promise<FolderResponseDto> {
		const folder = await this.moveFolderUsecase.execute(
			user.id,
			folderId,
			payload
		)
		const filesCount = await this.prisma.storageFile.count({
			where: { folderId: folder.id, userId: user.id }
		})
		return mapToFolderResponse(folder, filesCount)
	}

	@Delete(':folderId')
	@HttpCode(HttpStatus.NO_CONTENT)
	@ApiOperation({
		summary: 'Удалить папку',
		description: `
**Назначение:** Удаляет папку и все ее содержимое.

**Что происходит:**
- Все файлы в папке перемещаются в корзину
- Папка и вложенные папки удаляются навсегда
- Операция необратима для самих папок

**Важно:**
- Файлы можно восстановить из корзины
- Структура папок восстановлению не подлежит
`
	})
	@ApiParam({
		name: 'folderId',
		description: 'ID папки для удаления',
		example: 'clx123...'
	})
	@ApiNoContentResponse({
		description: 'Папка и ее содержимое были удалены.'
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	async deleteFolder(
		@Authorized() user: User,
		@Param('folderId') folderId: string
	): Promise<void> {
		await this.deleteFolderUsecase.execute(user.id, folderId)
	}
}
