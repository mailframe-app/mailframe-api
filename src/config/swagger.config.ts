import { INestApplication } from '@nestjs/common'
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger'

export function setupSwagger(app: INestApplication) {
	const config = getSwaggerConfig()

	const document = SwaggerModule.createDocument(app, config)

	SwaggerModule.setup('/api/docs', app, document, {
		jsonDocumentUrl: '/api/swagger.json',
		yamlDocumentUrl: '/api/swagger.yaml',
		customCssUrl: '/swagger/theme-muted.css',
		customSiteTitle: 'MailFrame API Documentation',
		swaggerOptions: {
			// Схемы свернуты по умолчанию
			defaultModelsExpandDepth: 0,
			defaultModelExpandDepth: 1,
			docExpansion: 'list',
			// tagsSorter: 'alpha',
			operationsSorter: 'alpha',
			displayRequestDuration: true,
			filter: true,
			persistAuthorization: true,
			tryItOutEnabled: true,
			deepLinking: true,
			showMutatedRequest: true,
			showRequestHeaders: true,
			displayOperationId: false
		}
	})
}

function getSwaggerConfig() {
	return new DocumentBuilder()
		.setTitle('MailFrame API')
		.setDescription(
			`
**Мощная платформа для email-маркетинга и CRM**

MailFrame предоставляет полнофункциональное API для создания и управления email-кампаниями, работы с контактами и файлами.

### Основные возможности
- **Аутентификация**: MFA, OAuth, управление сессиями
- **Пользователи**: Профили, настройки, персонализация
- **CRM**: Управление контактами, группы, кастомные поля, импорт/экспорт
- **Файлы**: Хранилище с S3, менеджер файлов, метаданные
- **Контент**: Переиспользуемые блоки, теги, шаблоны
- **Настройки**: SMTP конфигурация, уведомления

### Техстек
NestJS, TypeScript, PostgreSQL, Prisma, BullMQ, Redis, S3

### Дополнительная документация
[ReDoc версия](https://api.gpmailer.ru/api/redoc)
		`
		)
		.setVersion('1.0.0')
		.addApiKey(
			{
				type: 'apiKey',
				name: 'X-Session-Token',
				in: 'header',
				description:
					'Сессионный токен (получить через POST /api/session/login)'
			},
			'X-Session-Token'
		)
		.setContact(
			'MailFrame Support',
			'https://mailframe.io',
			'support@mailframe.io'
		)
		.setLicense('MIT', 'https://opensource.org/licenses/MIT')
		.build()
}
