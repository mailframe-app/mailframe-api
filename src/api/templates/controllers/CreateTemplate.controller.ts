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

import { CreateTemplateDto, TemplateListItemDto } from '../dtos'
import { CreateTemplateUseCase } from '../usecase/CreateTemplate.usecase'

@ApiTags('Шаблоны / Шаблоны писем')
@Controller('templates')
export class CreateTemplateController {
	constructor(
		private readonly createTemplateUseCase: CreateTemplateUseCase
	) {}

	@Post()
	@ApiOperation({
		summary: 'Создание нового шаблона',
		description: `
**Назначение:** Создает новый email-шаблон.

**Примеры использования:**
\`\`\`javascript
// Создание пустого шаблона
const emptyTemplate = {};

// Создание шаблона с контентом
const template = {
  name: "Новостная рассылка",
  editorState: { ROOT: { type: 'div', props: {}, nodes: [] } },
  bodyHtml: "<div><h1>Привет, {{username}}!</h1></div>",
  variableMapping: {
      "{{username}}": { fieldKey: "name", default: "Уважаемый клиент" }
    }
  },
  tagIds: ["tag-uuid-1", "tag-uuid-2"]
};
\`\`\`

**Особенности:**
- Все поля опциональны - можно создать полностью пустой шаблон
- Автоматическая генерация превью
- Поддержка системы переменных для персонализации
- Связывание с тегами
`
	})
	@ApiResponse({
		status: 201,
		description: 'Шаблон успешно создан.',
		type: TemplateListItemDto
	})
	@ApiResponse(COMMON_RESPONSES.BAD_REQUEST)
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	async createTemplate(
		@Body() dto: CreateTemplateDto,
		@Authorized() user: User
	): Promise<TemplateListItemDto> {
		return this.createTemplateUseCase.execute(dto, user.id)
	}
}
