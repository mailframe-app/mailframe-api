import {
	Body,
	Controller,
	HttpCode,
	HttpStatus,
	Param,
	Post,
	ValidationPipe
} from '@nestjs/common'
import {
	ApiAcceptedResponse,
	ApiBadRequestResponse,
	ApiBody,
	ApiNotFoundResponse,
	ApiOperation,
	ApiParam,
	ApiSecurity,
	ApiTags
} from '@nestjs/swagger'

import { Authorization, Authorized } from '@/core/decorators'
import type { User } from '@/generated/client'

import { StartImportDto } from '../dtos/start-import.dto'
import { StartImportUsecase } from '../usecase'

@ApiTags('Контакты / Импорт')
@Controller('contacts/import')
export class StartImportController {
	constructor(private readonly startImportUsecase: StartImportUsecase) {}

	@Post(':id/start')
	@HttpCode(HttpStatus.ACCEPTED)
	@ApiOperation({
		summary: 'Запуск процесса импорта',
		description: `
**Назначение:** Запускает фоновую задачу импорта контактов с расширенными режимами обновления.

**Возможности:**

- \`updateStrategy\` — стратегия для существующих контактов (по email):
  - \`insert\` — создавать только новые контакты, существующие пропускать
  - \`update_mapped\` — обновлять ТОЛЬКО поля, указанные в \`mapping\`
  - \`replace_mapped\` — перезаписывать ТОЛЬКО поля из \`mapping\`
- \`createNewFields\` (boolean) — автосоздание отсутствующих полей, описанных в \`mapping.createNewField\`
- \`restoreSoftDeleted\` (boolean) — восстановление контактов с \`isDeleted=true\` перед обновлением
- \`groupMode\` — назначение групп существующим: \`add\` (добавить) или \`replace\` (заменить все)
- \`ignoreEmptyValues\` (boolean) — игнорировать пустые значения, не перезаписывать ими поля
- \`valueMerge\` — политика слияния, если несколько колонок маппятся на один \`fieldKey\` в одной строке: \`last_wins\` | \`first_wins\`

**Требования:**
- В \`mapping\` обязательно должно быть сопоставление Email → \`email\`.
- Нельзя одновременно указывать \`groupId\` и \`createNewGroup\`.
		`
	})
	@ApiParam({
		name: 'id',
		description: 'ID сессии импорта, полученный на шаге загрузки файла',
		example: 'clxnmopd6000008l4hy25b22r'
	})
	@ApiBody({
		type: StartImportDto,
		description: 'Настройки маппинга полей и параметры импорта',
		examples: {
			insert_only: {
				summary: 'Простой импорт (только новые контакты)',
				description: 'Создаёт новые контакты, существующие пропускает',
				value: {
					mapping: {
						Email: { fieldKey: 'email' },
						FirstName: { fieldKey: 'fullName' },
						LastName: { fieldKey: 'fullName' },
						Company: { fieldKey: 'company' },
						Position: { fieldKey: 'position' }
					},
					updateStrategy: 'insert',
					createNewFields: false,
					restoreSoftDeleted: false,
					groupMode: 'add',
					ignoreEmptyValues: true,
					valueMerge: 'last_wins'
				}
			},
			update_existing: {
				summary: 'Обновлять существующих и добавлять новых',
				description:
					'У существующих обновляются ТОЛЬКО поля из mapping; новые создаются',
				value: {
					mapping: {
						Email: { fieldKey: 'email' },
						FirstName: { fieldKey: 'fullName' },
						LastName: { fieldKey: 'fullName' },
						Company: { fieldKey: 'company' },
						Position: { fieldKey: 'position' }
					},
					updateStrategy: 'update_mapped',
					createNewFields: false,
					restoreSoftDeleted: true,
					groupId: 'c04d2e60-a2eb-482c-87df-b3b36d75d0ac',
					groupMode: 'add',
					ignoreEmptyValues: true,
					valueMerge: 'last_wins'
				}
			}
		}
	})
	@ApiAcceptedResponse({
		description: 'Импорт успешно запущен',
		schema: {
			type: 'object',
			properties: {
				message: {
					type: 'string',
					example: 'Импорт поставлен в очередь на выполнение.'
				},
				importId: {
					type: 'string',
					example: 'clxnmopd6000008l4hy25b22r'
				}
			}
		}
	})
	@ApiBadRequestResponse({
		description: 'Ошибка валидации данных',
		content: {
			'application/json': {
				examples: {
					no_email: {
						summary: 'Отсутствует маппинг email',
						value: {
							statusCode: 400,
							message:
								'Поле email является обязательным для сопоставления.',
							error: 'Bad Request'
						}
					},
					group_conflict: {
						summary: 'Конфликт групп',
						value: {
							statusCode: 400,
							message:
								'Нельзя одновременно указывать существующую и новую группу.',
							error: 'Bad Request'
						}
					}
				}
			}
		}
	})
	@ApiNotFoundResponse({
		description: 'Сессия импорта не найдена',
		content: {
			'application/json': {
				example: {
					statusCode: 404,
					message: 'Сессия импорта не найдена.',
					error: 'Not Found'
				}
			}
		}
	})
	@ApiSecurity('X-Session-Token')
	@Authorization()
	async start(
		@Param('id') importId: string,
		@Body(
			new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true })
		)
		dto: StartImportDto,
		@Authorized() user: User
	) {
		return this.startImportUsecase.execute(user.id, importId, dto)
	}
}
