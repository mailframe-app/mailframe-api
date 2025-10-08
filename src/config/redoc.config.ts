import { RedocModule, RedocOptions } from '@andrewronscki/nestjs-redoc'
import { INestApplication } from '@nestjs/common'
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger'

export async function setupRedoc(app: INestApplication) {
	const config = new DocumentBuilder()
		.setTitle('MailFrame API')
		.setDescription(
			`
**MailFrame** — полнофункциональное API для создания и управления email-кампаниями, работы с контактами и файлами.

### Основные возможности

#### Аутентификация и безопасность
- Многофакторная аутентификация (MFA)
- OAuth интеграция с внешними провайдерами (Google, Yandex)
- Управление сессиями пользователей
- Безопасное хранение паролей и токенов

#### Управление пользователями
- Полнофункциональная система профилей
- Настройки и персонализация
- Управление аккаунтом и предпочтениями
- Система ролей и разрешений

#### CRM и управление контактами
- Создание и управление базой контактов
- Группировка контактов по категориям
- Кастомные поля для контактов
- Массовые операции с контактами
- Импорт/экспорт контактов из CSV
- Отслеживание активности и **engagement score**

#### Файловое хранилище
- Полнофункциональный файловый менеджер
- Организация файлов в папки
- Поддержка метаданных изображений
- Интеграция с S3-совместимыми хранилищами
- Автоматическая очистка неиспользуемых файлов

#### Шаблоны и блоки
- Переиспользуемые блоки контента
- Система тегов для организации
- Управление избранными элементами
- Версионирование контента

#### Настройки и конфигурация
- Настройки SMTP для отправки писем
- Тестирование почтовых настроек
- Конфигурация уведомлений

### Технический стек
- **Backend**: NestJS + TypeScript
- **Database**: PostgreSQL + Prisma ORM
- **Queue**: BullMQ + Redis
- **Storage**: S3-compatible storage
- **Auth**: JWT + Passport strategies
- **Validation**: class-validator + class-transformer

### API Характеристики
- RESTful API с четкой структурой
- Автоматическая валидация запросов
- Детальная обработка ошибок
- Логирование всех операций
- Поддержка пагинации и фильтрации
- Swagger/OpenAPI документация

### Интеграции
- Внешние OAuth провайдеры
- Email сервисы (SMTP)
- Webhooks для отслеживания событий
- S3-совместимые хранилища

#### Рассылки и трекинг
- Кампании: черновики, запуск, планирование, отмена, повтор неудачных, reopen
- Снимок шаблона на старте/планировании
- Обёртка HTML, инъекция трекинга и unsubscribe
- Трекинг открытий/кликов, отписка с HMAC-подписью
- Статистика кампаний: общая и детализированная, топ ошибок
- Контактная аналитика и логи
			
		`
		)
		.setVersion('1.0.0')
		.addApiKey(
			{
				type: 'apiKey',
				name: 'X-Session-Token',
				in: 'header',
				description: 'Session token (выдается после логина)'
			},
			'X-Session-Token'
		)
		.setContact('MailFrame', 'https://mailframe.io', 'support@mailframe.io')
		.setLicense('MIT', 'https://opensource.org/licenses/MIT')
		.build()

	const document = SwaggerModule.createDocument(app, config)

	const redocOptions: RedocOptions = {
		title: 'MailFrame API',
		hideDownloadButton: false,
		disableSearch: false,
		pathInMiddlePanel: true,
		expandResponses: '200,201',
		requiredPropsFirst: true,
		sortPropsAlphabetically: true,
		sortOperationsAlphabetically: true,
		hideHostname: false,
		// auth: {
		// 	enabled: true,
		// 	user: 'admin',
		// 	password: '63dQzj6y5ZRI'
		// },
		theme: {
			sidebar: {
				backgroundColor: '#1e293b',
				textColor: '#f1f5f9'
			},
			rightPanel: {
				backgroundColor: '#0f172a'
			}
		},
		tagGroups: [
			{
				name: 'Аутентификация и безопасность',
				tags: [
					'Аутентификация',
					'Двухфакторная аутентификация',
					'Аутентификация через внешние сервисы',
					'Управление сессиями'
				]
			},
			{
				name: 'Управление пользователями',
				tags: [
					'Управление аккаунтом',
					'Профиль пользователя',
					'Настройки SMTP'
				]
			},
			{
				name: 'CRM и контакты',
				tags: [
					'Контакты / Базовые действия',
					'Контакты / Группы',
					'Контакты / Массовые операции',
					'Контакты / Импорт',
					'Контакты / Импорт v2',
					'Контакты / Поля контактов',
					'Контакты / Корзина',
					'Контакты / Статистика почты',
					'Контакты / Select fields (В разработке)'
				]
			},
			{
				name: 'Файловое хранилище',
				tags: [
					'Файловый менеджер',
					'Файловый менеджер / Папки',
					'Файловый менеджер / Файлы',
					'Файловый менеджер / Корзина'
				]
			},
			{
				name: 'Контент и шаблоны',
				tags: [
					'Шаблоны / Теги',
					'Шаблоны / Переиспользуемые Блоки',
					'Шаблоны / Шаблоны писем'
				]
			},
			{
				name: 'Рассылки / Кампании',
				tags: [
					'Кампании / Черновики и просмотр',
					'Кампании / Запуск и планирование',
					'Кампании / Управление отправкой',
					'Кампании / Статистика',
					'Кампании / Логи отправки'
				]
			},
			{
				name: 'Аналитика',
				tags: ['Аналитика']
			},
			{
				name: 'Трекинг',
				tags: ['Рассылки / Трекинг']
			}
		]
	}

	await RedocModule.setup('/api/redoc', app, document, redocOptions)
}
