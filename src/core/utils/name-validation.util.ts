/**
 * Утилиты для работы с именами (только очистка)
 * Валидация выполняется через декораторы в DTO
 */

/**
 * Очищает имя от лишних пробелов
 * @param name - имя для очистки
 * @returns очищенное имя
 */
export function sanitizeUserName(name: string): string {
	if (!name || typeof name !== 'string') {
		return ''
	}

	return name
		.trim() // Удаляем пробелы в начале и конце
		.replace(/\s{2,}/g, ' ') // Заменяем множественные пробелы на одинарные
}

/**
 * Универсальная функция очистки для любых типов имен
 * Алиас для sanitizeUserName для лучшей читаемости
 */
export const sanitizeName: (name: string) => string = sanitizeUserName

/**
 * Очищает имя и проверяет что результат не пустой
 * @param name - имя для очистки
 * @returns очищенное имя или throws error если пустое
 */
export function sanitizeNameStrict(name: string): string {
	const sanitized = sanitizeName(name)
	if (!sanitized) {
		throw new Error('Имя не может быть пустым после очистки')
	}
	return sanitized
}
