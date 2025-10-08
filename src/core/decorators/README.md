# 🏷️ Декораторы валидации имен

## 📋 Готовые пресеты

### Имена пользователей
```typescript
@IsUserName()
public name: string
```

### Должности
```typescript
@IsJobTitle()
public position: string
```

### Названия компаний
```typescript
@IsCompanyName()
public companyName: string
```

### Короткие имена (теги)
```typescript
@IsShortName()
public tag: string
```

## ⚙️ Кастомная настройка

```typescript
@IsValidName({
  minLength: 3,
  maxLength: 100,
  allowMultipleSpaces: true,
  customForbiddenChars: ['<', '>', '&']
})
public customField: string
```

## 🔧 В usecase только очистка

```typescript
import { sanitizeUserName } from '@/core/utils'

const cleanName = sanitizeUserName(dirtyName)
```

## 📊 Настройки по умолчанию

| Пресет | minLength | maxLength | Особенности |
|--------|-----------|-----------|-------------|
| IsUserName | 2 | 50 | Стандартные запрещенные символы |
| IsJobTitle | 2 | 100 | Длиннее для должностей |
| IsCompanyName | 2 | 200 | Разрешены скобки и некоторые символы |
| IsShortName | 1 | 30 | Для тегов и коротких полей |
