Контакты

#### 1.1 Дедупликация

- `POST /api/v1/contacts/duplicates/find` // Поиск дубликатов
- `GET /api/v1/contacts/duplicates` // Список дубликатов
- `POST /api/v1/contacts/duplicates/merge` // Слияние дубликатов

#### 1.2 Настройки таблицы и фильтров

- `GET /api/v1/contacts/table-settings` // Получить настройки
- `PUT /api/v1/contacts/table-settings` // Сохранить настройки
- `POST /api/v1/contacts/filters/save` // Сохранение фильтра
- `GET /api/v1/contacts/filters/saved` // Сохраненные фильтры

#### 1.3 Экспорт

- `GET /api/v1/contacts/export/csv` // Экспорт в CSV
- `GET /api/v1/contacts/export/excel` // Экспорт в Excel

#### 1.4 Импорт

- добавить эндпоинт POST /contacts/import/:id/resume.
- добавить эндпоинт GET /contacts/import/:id/preview, который будет возвращать первые N строк из файла для предпросмотра перед маппингом.

# Документация

https://api.gpmailer.ru/api/docs
https://api.gpmailer.ru/api/redoc
https://api.gpmailer.ru/api/swagger.json


INSERT INTO "template_tags" (id, name, slug, type, "user_id") VALUES
(gen_random_uuid(), 'Промоакция', 'promo', 'template', NULL),
(gen_random_uuid(), 'Новостная рассылка', 'newsletter', 'template', NULL),
(gen_random_uuid(), 'Транзакционное', 'transactional', 'template', NULL),
(gen_random_uuid(), 'Приветственное', 'welcome', 'template', NULL);