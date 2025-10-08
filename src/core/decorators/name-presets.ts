import { ValidationOptions } from 'class-validator'

import { IsValidName, NameValidationOptions } from './is-valid-name.decorator'

/**
 * Декоратор для имен пользователей
 */
export function IsUserName(validationOptions?: ValidationOptions) {
	const options: NameValidationOptions = {
		minLength: 2,
		maxLength: 50,
		allowMultipleSpaces: false,
		allowLeadingTrailingSpaces: false
	}

	return IsValidName(options, {
		message:
			'Имя пользователя содержит недопустимые символы или неправильно отформатировано',
		...validationOptions
	})
}

/**
 * Декоратор для должностей
 */
export function IsJobTitle(validationOptions?: ValidationOptions) {
	const options: NameValidationOptions = {
		minLength: 2,
		maxLength: 100,
		allowMultipleSpaces: false,
		allowLeadingTrailingSpaces: false
	}

	return IsValidName(options, {
		message:
			'Должность содержит недопустимые символы или неправильно отформатирована',
		...validationOptions
	})
}

/**
 * Декоратор для названий компаний
 */
export function IsCompanyName(validationOptions?: ValidationOptions) {
	const options: NameValidationOptions = {
		minLength: 2,
		maxLength: 200,
		allowMultipleSpaces: false,
		allowLeadingTrailingSpaces: false,
		customForbiddenChars: [
			'<',
			'>',
			'&',
			'"',
			"'",
			'\\',
			'|',
			'*',
			'?',
			';',
			'=',
			'@',
			'#',
			'$',
			'%',
			'^',
			'`',
			'~',
			'[',
			']',
			'{',
			'}'
		]
	}

	return IsValidName(options, {
		message:
			'Название компании содержит недопустимые символы или неправильно отформатировано',
		...validationOptions
	})
}

/**
 * Декоратор для коротких имен (например, теги)
 */
export function IsShortName(validationOptions?: ValidationOptions) {
	const options: NameValidationOptions = {
		minLength: 1,
		maxLength: 30,
		allowMultipleSpaces: false,
		allowLeadingTrailingSpaces: false
	}

	return IsValidName(options, {
		message:
			'Поле содержит недопустимые символы или неправильно отформатировано',
		...validationOptions
	})
}

/**
 * Декоратор для паролей
 */
export function IsPassword(validationOptions?: ValidationOptions) {
	const options: NameValidationOptions = {
		minLength: 8,
		maxLength: 128,
		allowMultipleSpaces: false,
		allowLeadingTrailingSpaces: false,
		customForbiddenChars: [' '] // Запрещаем только пробелы
	}

	return IsValidName(options, {
		message: 'Пароль не может содержать пробелы',
		...validationOptions
	})
}
