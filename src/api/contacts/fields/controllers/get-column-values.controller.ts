import { Controller, Get, Param, Query } from '@nestjs/common'
import {
	ApiBadRequestResponse,
	ApiOkResponse,
	ApiOperation,
	ApiParam,
	ApiResponse,
	ApiSecurity,
	ApiTags
} from '@nestjs/swagger'

import { COMMON_RESPONSES } from '@/core/constants/swagger'
import { Authorization, Authorized } from '@/core/decorators'
import { User } from '@/generated/client'

import { GetColumnValuesQueryDto, GetColumnValuesResponseDto } from '../dtos'
import { GetColumnValuesUsecase } from '../usecase/GetColumnValues/GetColumnValues.usecase'

@ApiTags('Контакты / Поля контактов')
@Controller('contacts/fields')
export class GetColumnValuesController {
	constructor(
		private readonly getColumnValuesUsecase: GetColumnValuesUsecase
	) {}

	@Get(':fieldKey/values')
	@ApiOperation({
		summary: 'Получение уникальных значений поля для фильтрации',
		description: `
**Назначение:** Возвращает список уникальных значений указанного поля для построения фильтров в таблице контактов.

**Как это работает:**
1. Проверяет существование поля у пользователя по ключу
2. Для SELECT полей возвращает опции из fieldMetadata
3. Для остальных типов полей делает GROUP BY запрос к базе
4. Подсчитывает количество контактов для каждого значения
5. Применяет поиск если указан параметр search

**Особенности для разных типов полей:**
- **SELECT поля:** возвращает опции из fieldMetadata с подсчетом использования
- **Остальные поля:** возвращает уникальные значения из базы данных
- **Поиск:** фильтрует значения по поисковому запросу (case-insensitive)
- **Лимит:** максимум 50 значений для производительности

**Применение:** Построение фильтров в таблице контактов с отображением количества записей.
`
	})
	@ApiParam({
		name: 'fieldKey',
		description: 'Ключ поля для получения значений',
		example: 'city'
	})
	@ApiOkResponse({
		description: 'Значения поля успешно получены',
		type: GetColumnValuesResponseDto,
		content: {
			'application/json': {
				example: {
					fieldKey: 'city',
					fieldType: 'TEXT',
					values: [
						{ value: 'Москва', label: 'Москва', count: 25 },
						{
							value: 'Санкт-Петербург',
							label: 'Санкт-Петербург',
							count: 15
						}
					]
				}
			}
		}
	})
	@ApiBadRequestResponse({
		description: 'Поле не найдено',
		content: {
			'application/json': {
				example: {
					message: "Поле 'nonexistent' не найдено",
					statusCode: 400
				}
			}
		}
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	async getColumnValues(
		@Param('fieldKey') fieldKey: string,
		@Query() query: GetColumnValuesQueryDto,
		@Authorized() user: User
	): Promise<GetColumnValuesResponseDto> {
		return await this.getColumnValuesUsecase.execute(
			user.id,
			fieldKey,
			query.search
		)
	}
}
