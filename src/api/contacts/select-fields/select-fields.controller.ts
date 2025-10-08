import { Body, Controller, Get, Param, Post } from '@nestjs/common'
import {
	ApiHeader,
	ApiOperation,
	ApiParam,
	ApiResponse,
	ApiTags
} from '@nestjs/swagger'

import { Authorization, Authorized } from '@/core/decorators'
import { User } from '@/generated/client'

import {
	AddSelectFieldOptionDto,
	AddSelectFieldOptionFromLabelDto,
	AddSelectFieldOptionResponseDto,
	AnalyzeTextFieldValuesResponseDto,
	ConvertTextToSelectFieldDto,
	ConvertTextToSelectFieldResponseDto,
	ValidateSelectFieldsDto,
	ValidateSelectFieldsResponseDto
} from './dtos/select-fields.dto'
import { AddSelectFieldOptionUsecase } from './usecase/AddSelectFieldOption/AddSelectFieldOption.usecase'
import { AnalyzeTextFieldValuesUsecase } from './usecase/AnalyzeTextFieldValues/AnalyzeTextFieldValues.usecase'
import { ConvertTextToSelectFieldUsecase } from './usecase/ConvertTextToSelectField/ConvertTextToSelectField.usecase'
import { ValidateSelectFieldValueUsecase } from './usecase/ValidateSelectFieldValue/ValidateSelectFieldValue.usecase'

@ApiTags('Контакты / Select fields (В разработке)')
@Controller('contacts/select-fields')
export class SelectFieldsController {
	constructor(
		private readonly validateSelectFieldValueUsecase: ValidateSelectFieldValueUsecase,
		private readonly analyzeTextFieldValuesUsecase: AnalyzeTextFieldValuesUsecase,
		private readonly convertTextToSelectFieldUsecase: ConvertTextToSelectFieldUsecase,
		private readonly addSelectFieldOptionUsecase: AddSelectFieldOptionUsecase
	) {}

	@Post('validate')
	@ApiOperation({
		summary: 'Валидация значений SELECT полей',
		description: `
**Назначение:** Проверяет корректность значений SELECT полей перед созданием или обновлением контакта.

**Новые возможности:**
- **Гибкая валидация:** Можно выбрать строгий режим или режим с предупреждениями
- **Уровни серьезности:** Ошибки (блокируют операцию) и предупреждения (позволяют продолжить)
- **Кастомные значения:** Поддержка полей с allowCustomValues

**Как работает валидация:**
1. Анализирует переданные поля и определяет, какие из них являются SELECT полями
2. Проверяет, что значения соответствуют доступным опциям
3. Для множественного выбора проверяет формат массива
4. Возвращает детальную информацию об ошибках и предупреждениях

**Строгий режим vs Гибкий режим:**
- **strictMode: true** - любое неизвестное значение вызывает ошибку
- **strictMode: false** - неизвестные значения генерируют предупреждения, но не блокируют операцию

**Пример использования:**
\`\`\`javascript
// Гибкая валидация (по умолчанию)
POST /api/v1/contacts/select-fields/validate
{
  "fieldsToValidate": {
    "city": "Екатеринбург"  // Нет в списке, но не блокирует
  },
  "strictMode": false
}

// Ответ:
{
  "isValid": true,
  "canProceed": true,
  "errors": [],
  "warnings": [
    {
      "fieldKey": "city",
      "fieldName": "Город",
      "invalidValue": "Екатеринбург",
      "severity": "warning",
      "errorMessage": "Значение 'Екатеринбург' будет сохранено как есть. Рекомендуется добавить в список опций."
    }
  ]
}
\`\`\`
        `
	})
	@ApiResponse({
		status: 200,
		description: 'Результат валидации',
		type: ValidateSelectFieldsResponseDto,
		examples: {
			'Гибкая валидация с предупреждением': {
				summary: 'Неизвестное значение в гибком режиме',
				value: {
					isValid: true,
					canProceed: true,
					errors: [],
					warnings: [
						{
							fieldKey: 'city',
							fieldName: 'Город',
							invalidValue: 'Екатеринбург',
							availableOptions: ['moscow', 'spb', 'novosibirsk'],
							errorMessage:
								"Поле 'Город': значение 'Екатеринбург' не найдено в списке опций и будет сохранено как есть. Доступные значения: moscow, spb, novosibirsk",
							severity: 'warning'
						}
					]
				}
			},
			'Строгая валидация с ошибкой': {
				summary: 'Неизвестное значение в строгом режиме',
				value: {
					isValid: false,
					canProceed: false,
					errors: [
						{
							fieldKey: 'city',
							fieldName: 'Город',
							invalidValue: 'Екатеринбург',
							availableOptions: ['moscow', 'spb', 'novosibirsk'],
							errorMessage:
								"Поле 'Город': значение 'Екатеринбург' не найдено в списке опций и должно быть исправлено. Доступные значения: moscow, spb, novosibirsk",
							severity: 'error'
						}
					],
					warnings: []
				}
			}
		}
	})
	@ApiResponse({
		status: 401,
		description: 'Пользователь не авторизован'
	})
	@ApiHeader({
		name: 'X-Session-Token',
		description: 'Токен сессии пользователя',
		required: true,
		example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'
	})
	@Authorization()
	async validateSelectFields(
		@Body() validateDto: ValidateSelectFieldsDto,
		@Authorized() user: User
	): Promise<ValidateSelectFieldsResponseDto> {
		return await this.validateSelectFieldValueUsecase.execute({
			userId: user.id,
			fieldsToValidate: validateDto.fieldsToValidate,
			strictMode: validateDto.strictMode
		})
	}

	@Get('analyze/:fieldKey')
	@ApiOperation({
		summary: 'Анализ TEXT поля для конвертации в SELECT',
		description: `
**Назначение:** Анализирует существующие значения TEXT/TEXTAREA поля для подготовки к конвертации в SELECT поле.

**Что анализируется:**
1. **Уникальные значения** - частота использования каждого значения
2. **Дублирующиеся значения** - группировка похожих значений ("Москва", "москва", "МСК")
3. **Рекомендации** - стоит ли конвертировать поле в SELECT
4. **Предложения опций** - автоматически сгенерированные варианты для SELECT

**Алгоритм анализа:**
- Нормализация значений (приведение к нижнему регистру, удаление знаков препинания)
- Группировка похожих значений
- Подсчет частоты использования
- Генерация рекомендаций на основе количества уникальных значений и дублей

**Критерии рекомендации конвертации:**
- ✅ 4-20 уникальных значений
- ✅ Более 30% дублирующихся значений
- ❌ Менее 4 значений (слишком мало)
- ❌ Более 50 значений (слишком много)

**Пример использования:**
\`\`\`javascript
// Анализ поля "Город"
GET /api/v1/contacts/select-fields/analyze/city

// Система найдет значения типа:
// "Москва", "москва", "МСК", "Санкт-Петербург", "СПб", "Питер"
// И предложит группировку:
// { value: "moscow", label: "Москва", mergeValues: ["Москва", "москва", "МСК"] }
// { value: "spb", label: "Санкт-Петербург", mergeValues: ["Санкт-Петербург", "СПб", "Питер"] }
\`\`\`
        `
	})
	@ApiParam({
		name: 'fieldKey',
		description: 'Ключ TEXT/TEXTAREA поля для анализа',
		example: 'city'
	})
	@ApiResponse({
		status: 200,
		description: 'Результат анализа поля',
		type: AnalyzeTextFieldValuesResponseDto,
		examples: {
			'Рекомендуется конвертация': {
				summary: 'Поле подходит для конвертации в SELECT',
				value: {
					success: true,
					fieldKey: 'city',
					fieldName: 'Город',
					totalContacts: 150,
					contactsWithValues: 120,
					emptyValues: 30,
					uniqueValues: [
						{
							value: 'Москва',
							count: 45,
							percentage: 37.5,
							normalizedValue: 'москва'
						},
						{
							value: 'москва',
							count: 8,
							percentage: 6.7,
							normalizedValue: 'москва'
						},
						{
							value: 'Санкт-Петербург',
							count: 25,
							percentage: 20.8,
							normalizedValue: 'санктпетербург'
						},
						{
							value: 'СПб',
							count: 12,
							percentage: 10.0,
							normalizedValue: 'санктпетербург'
						}
					],
					suggestedOptions: [
						{
							value: 'moscow',
							label: 'Москва',
							mergeValues: ['Москва', 'москва', 'МСК'],
							totalCount: 53
						},
						{
							value: 'spb',
							label: 'Санкт-Петербург',
							mergeValues: ['Санкт-Петербург', 'СПб', 'Питер'],
							totalCount: 37
						}
					],
					conversionRecommendation: {
						isRecommended: true,
						reason: 'Рекомендуется конвертация: найдено 3 группы дублирующихся значений, что составляет 45% от всех значений',
						duplicateGroups: [
							{
								normalizedValue: 'москва',
								originalValues: ['Москва', 'москва', 'МСК'],
								totalCount: 53
							}
						]
					}
				}
			},
			'Не рекомендуется конвертация': {
				summary: 'Слишком много уникальных значений',
				value: {
					success: true,
					fieldKey: 'company',
					fieldName: 'Компания',
					totalContacts: 500,
					contactsWithValues: 480,
					emptyValues: 20,
					uniqueValues: [],
					suggestedOptions: [],
					conversionRecommendation: {
						isRecommended: false,
						reason: 'Слишком много уникальных значений (347). Рассмотрите возможность группировки или оставьте как TEXT поле',
						duplicateGroups: []
					}
				}
			}
		}
	})
	@ApiResponse({
		status: 404,
		description: 'Поле не найдено',
		examples: {
			'Поле не существует': {
				summary: 'Указанное поле не найдено',
				value: {
					message: "Поле с ключом 'nonexistent_field' не найдено",
					statusCode: 404
				}
			}
		}
	})
	@ApiResponse({
		status: 400,
		description: 'Поле не является TEXT/TEXTAREA',
		examples: {
			'Неподходящий тип поля': {
				summary: 'Поле уже является SELECT или другим типом',
				value: {
					message:
						"Поле 'clientStatus' имеет тип 'SELECT'. Анализ поддерживается только для TEXT и TEXTAREA полей",
					statusCode: 400
				}
			}
		}
	})
	@ApiResponse({
		status: 401,
		description: 'Пользователь не авторизован'
	})
	@ApiHeader({
		name: 'X-Session-Token',
		description: 'Токен сессии пользователя',
		required: true,
		example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'
	})
	@Authorization()
	async analyzeTextFieldValues(
		@Param('fieldKey') fieldKey: string,
		@Authorized() user: User
	): Promise<AnalyzeTextFieldValuesResponseDto> {
		return await this.analyzeTextFieldValuesUsecase.execute(
			user.id,
			fieldKey
		)
	}

	@Post('convert-to-select')
	@ApiOperation({
		summary: 'Конвертация TEXT поля в SELECT',
		description: `
**Назначение:** Конвертирует существующее TEXT/TEXTAREA поле в SELECT поле с автоматическим преобразованием всех существующих данных.

**Процесс конвертации:**
1. **Валидация** - проверка корректности опций и маппинга
2. **Обновление схемы** - изменение типа поля на SELECT
3. **Миграция данных** - преобразование существующих значений согласно маппингу
4. **Отчет** - статистика по обновленным контактам

**Стратегии обработки немаппированных значений:**
- \`keep\` - сохранить как есть (или заменить на defaultValue)
- \`clear\` - удалить значение у контакта
- \`error\` - прервать операцию при обнаружении немаппированных значений

**Безопасность:**
- Операция выполняется в транзакции
- При ошибке все изменения откатываются
- Подробная статистика изменений

**Пример использования:**
\`\`\`javascript
// Конвертация поля "Город"
POST /api/v1/contacts/select-fields/convert-to-select
{
  "fieldKey": "city",
  "selectOptions": [
    {
      "value": "moscow",
      "label": "Москва",
      "mergeValues": ["Москва", "москва", "МСК", "Московская обл."]
    },
    {
      "value": "spb", 
      "label": "Санкт-Петербург",
      "mergeValues": ["Санкт-Петербург", "СПб", "Питер"]
    }
  ],
  "allowMultiple": false,
  "unmappedValuesAction": "keep",
  "defaultValueForUnmapped": "other"
}

// Результат:
// - Поле изменено на SELECT
// - 150 контактов обновлено
// - "Москва", "москва", "МСК" → "moscow"
// - "Санкт-Петербург", "СПб" → "spb"  
// - Неизвестные города → "other"
\`\`\`
        `
	})
	@ApiResponse({
		status: 200,
		description: 'Поле успешно конвертировано',
		type: ConvertTextToSelectFieldResponseDto,
		examples: {
			'Успешная конвертация': {
				summary: 'Поле конвертировано, данные обновлены',
				value: {
					success: true,
					message:
						"Поле 'Город' успешно конвертировано в SELECT. Обновлено 115 контактов",
					fieldId: 'field-uuid-123',
					fieldKey: 'city',
					convertedField: {
						id: 'field-uuid-123',
						name: 'Город',
						key: 'city',
						fieldType: 'SELECT',
						fieldMetadata: {
							options: [
								{ value: 'moscow', label: 'Москва' },
								{ value: 'spb', label: 'Санкт-Петербург' }
							],
							allowMultiple: false
						}
					},
					conversionStats: {
						totalContacts: 120,
						contactsUpdated: 115,
						valuesConverted: 110,
						unmappedValues: [
							{
								value: 'Неизвестный город',
								count: 5,
								action: 'defaulted'
							}
						]
					}
				}
			}
		}
	})
	@ApiResponse({
		status: 400,
		description: 'Ошибки валидации',
		examples: {
			'Некорректные опции': {
				summary: 'Ошибки в selectOptions',
				value: {
					message: [
						"Дублирующееся значение value: 'moscow'",
						"Опция 'spb' должна содержать массив mergeValues"
					],
					error: 'Bad Request',
					statusCode: 400
				}
			},
			'Немаппированные значения': {
				summary:
					'Найдены значения без маппинга при unmappedValuesAction=error',
				value: {
					message:
						"Найдены немаппированные значения: 'Екатеринбург'. Добавьте их в selectOptions или измените unmappedValuesAction",
					statusCode: 400
				}
			}
		}
	})
	@ApiResponse({
		status: 404,
		description: 'Поле не найдено'
	})
	@ApiResponse({
		status: 401,
		description: 'Пользователь не авторизован'
	})
	@ApiHeader({
		name: 'X-Session-Token',
		description: 'Токен сессии пользователя',
		required: true,
		example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'
	})
	@Authorization()
	async convertTextToSelectField(
		@Body() convertDto: ConvertTextToSelectFieldDto,
		@Authorized() user: User
	): Promise<ConvertTextToSelectFieldResponseDto> {
		return await this.convertTextToSelectFieldUsecase.execute({
			userId: user.id,
			...convertDto
		})
	}

	@Post('add-option')
	@ApiOperation({
		summary: 'Добавление новой опции в SELECT поле',
		description: `
**Назначение:** Добавляет новую опцию в существующее SELECT поле. Решает проблему, когда нужно создать контакт с городом, которого нет в списке.

**Когда использовать:**
1. **Новый контакт:** Пользователь вводит город "Екатеринбург", которого нет в SELECT поле "Город"
2. **Расширение списка:** Администратор добавляет новые варианты в поле "Статус клиента"
3. **Динамические данные:** Список опций растет по мере использования системы

**Процесс:**
1. Проверяет, что поле существует и является SELECT полем
2. Валидирует новую опцию (уникальность value и label)
3. Добавляет опцию в metadata поля
4. Возвращает обновленные метаданные

**Валидация опции:**
- \`value\` - уникальный ключ (латинские буквы, цифры, подчеркивания, дефисы)
- \`label\` - отображаемый текст (любые символы)
- Проверка на дублирование существующих опций

**Пример сценария:**
\`\`\`javascript
// 1. Пользователь создает контакт с городом "Екатеринбург"
// 2. Система показывает ошибку валидации
// 3. Администратор добавляет новую опцию:

POST /api/v1/contacts/select-fields/add-option
{
  "fieldKey": "city",
  "newOption": {
    "value": "ekaterinburg",
    "label": "Екатеринбург"
  }
}

// 4. Теперь можно создать контакт с этим городом
\`\`\`
        `
	})
	@ApiResponse({
		status: 200,
		description: 'Опция успешно добавлена',
		type: AddSelectFieldOptionResponseDto,
		examples: {
			'Успешное добавление': {
				summary: 'Новая опция добавлена в SELECT поле',
				value: {
					success: true,
					message:
						"Опция 'Екатеринбург' успешно добавлена в поле 'Город'",
					fieldId: 'field-uuid-123',
					fieldKey: 'city',
					addedOption: {
						value: 'ekaterinburg',
						label: 'Екатеринбург'
					},
					totalOptions: 4,
					updatedMetadata: {
						options: [
							{ value: 'moscow', label: 'Москва' },
							{ value: 'spb', label: 'Санкт-Петербург' },
							{ value: 'novosibirsk', label: 'Новосибирск' },
							{ value: 'ekaterinburg', label: 'Екатеринбург' }
						],
						allowMultiple: false
					}
				}
			}
		}
	})
	@ApiResponse({
		status: 400,
		description: 'Ошибки валидации',
		examples: {
			'Дублирующаяся опция': {
				summary: 'Опция с таким value уже существует',
				value: {
					message: "Опция с value 'moscow' уже существует",
					statusCode: 400
				}
			},
			'Некорректный формат': {
				summary: 'Неправильный формат value',
				value: {
					message:
						'value опции может содержать только латинские буквы, цифры, подчеркивания и дефисы',
					statusCode: 400
				}
			}
		}
	})
	@ApiResponse({
		status: 404,
		description: 'Поле не найдено'
	})
	@ApiResponse({
		status: 401,
		description: 'Пользователь не авторизован'
	})
	@ApiHeader({
		name: 'X-Session-Token',
		description: 'Токен сессии пользователя',
		required: true,
		example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'
	})
	@Authorization()
	async addSelectFieldOption(
		@Body() addOptionDto: AddSelectFieldOptionDto,
		@Authorized() user: User
	): Promise<AddSelectFieldOptionResponseDto> {
		return await this.addSelectFieldOptionUsecase.execute({
			userId: user.id,
			fieldKey: addOptionDto.fieldKey,
			newOption: addOptionDto.newOption
		})
	}

	@Post('add-option-from-label')
	@ApiOperation({
		summary: 'Добавление опции с автогенерацией value',
		description: `
**Назначение:** Упрощенный способ добавления опции - передаете только label, а value генерируется автоматически.

**Когда использовать:**
- Быстрое добавление опций без заботы о формате value
- Интеграция с пользовательским интерфейсом
- Массовое добавление опций

**Алгоритм генерации value:**
1. Приводит label к нижнему регистру
2. Убирает знаки препинания
3. Заменяет пробелы на подчеркивания
4. Ограничивает длину до 50 символов

**Примеры генерации:**
- "Екатеринбург" → "ekaterinburg"
- "Санкт-Петербург" → "sankt_peterburg"
- "New York" → "new_york"
- "Москва (центр)" → "moskva_centr"

**Пример использования:**
\`\`\`javascript
POST /api/v1/contacts/select-fields/add-option-from-label
{
  "fieldKey": "city",
  "label": "Екатеринбург"
}

// Автоматически создаст:
// {
//   "value": "ekaterinburg",
//   "label": "Екатеринбург"
// }
\`\`\`
        `
	})
	@ApiResponse({
		status: 200,
		description: 'Опция успешно добавлена с автогенерированным value',
		type: AddSelectFieldOptionResponseDto,
		examples: {
			'Автогенерация value': {
				summary: 'Value сгенерирован из label',
				value: {
					success: true,
					message:
						"Опция 'Екатеринбург' успешно добавлена в поле 'Город'",
					fieldId: 'field-uuid-123',
					fieldKey: 'city',
					addedOption: {
						value: 'ekaterinburg',
						label: 'Екатеринбург'
					},
					totalOptions: 4,
					updatedMetadata: {
						options: [
							{ value: 'moscow', label: 'Москва' },
							{ value: 'spb', label: 'Санкт-Петербург' },
							{ value: 'novosibirsk', label: 'Новосибирск' },
							{ value: 'ekaterinburg', label: 'Екатеринбург' }
						],
						allowMultiple: false
					}
				}
			}
		}
	})
	@ApiResponse({
		status: 400,
		description: 'Ошибки валидации или дублирование'
	})
	@ApiResponse({
		status: 404,
		description: 'Поле не найдено'
	})
	@ApiResponse({
		status: 401,
		description: 'Пользователь не авторизован'
	})
	@ApiHeader({
		name: 'X-Session-Token',
		description: 'Токен сессии пользователя',
		required: true,
		example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'
	})
	@Authorization()
	async addSelectFieldOptionFromLabel(
		@Body() addOptionDto: AddSelectFieldOptionFromLabelDto,
		@Authorized() user: User
	): Promise<AddSelectFieldOptionResponseDto> {
		return await this.addSelectFieldOptionUsecase.addOptionFromLabel(
			user.id,
			addOptionDto.fieldKey,
			addOptionDto.label
		)
	}
}
