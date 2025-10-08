import { Body, Controller, Post } from '@nestjs/common'
import {
	ApiOperation,
	ApiResponse,
	ApiSecurity,
	ApiTags
} from '@nestjs/swagger'

import { COMMON_RESPONSES } from '@/core/constants/swagger'
import { Authorization, Authorized } from '@/core/decorators'
import { User } from '@/generated/client'

import { BlockResponseDto, CreateBlockDto } from '../dtos'
import { CreateBlockUseCase } from '../usecase/CreateBlock.usecase'

@ApiTags('Шаблоны / Переиспользуемые Блоки')
@Controller('blocks')
export class CreateBlockController {
	constructor(private readonly createBlockUseCase: CreateBlockUseCase) {}

	@Post()
	@ApiOperation({
		summary: 'Создание нового блока',
		description: `
**Назначение:** Создает новый переиспользуемый блок контента с автоматической генерацией превью изображения.

**Как это работает:**
1. Создание записи блока в базе данных с привязкой к пользователю
2. Подключение выбранных тегов к блоку
3. Генерация превью изображения из HTML с помощью Puppeteer
4. Загрузка превью в S3 хранилище в папку \`previews/blocks/{userId}\`
5. Создание записи файла превью в StorageFile
6. Связывание блока с файлом превью

**Примеры использования:**
\`\`\`javascript
// Создание простого текстового блока
const blockData = {
  name: "Заголовок статьи",
  content: {
    type: "heading",
    level: 1,
    children: [{ text: "Привет, мир!" }]
  },
  html: "<h1>Привет, мир!</h1>",
  tags: ["tag-uuid-1", "tag-uuid-2"]
};

const response = await fetch('/api/blocks', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'X-Session-Token': sessionToken
  },
  body: JSON.stringify(blockData)
});
\`\`\`

**Валидация:**
- ✅ Название блока обязательно
- ✅ JSON содержимое должно быть валидным объектом
- ✅ HTML необходим для генерации превью
- ✅ Теги должны существовать у пользователя
- ⚠️ Превью генерируется асинхронно, при ошибке блок создается без превью

**Результат:**
- Новый блок с уникальным ID
- Автоматически сгенерированное превью (PNG, загружается в S3)
- Связанные теги
- \`isFavorite: false\` по умолчанию
`
	})
	@ApiResponse({
		status: 201,
		description: 'Блок успешно создан.',
		type: BlockResponseDto
	})
	@ApiResponse(COMMON_RESPONSES.BAD_REQUEST)
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	async createBlock(
		@Body() dto: CreateBlockDto,
		@Authorized() user: User
	): Promise<BlockResponseDto> {
		return this.createBlockUseCase.execute(dto, user.id)
	}
}
