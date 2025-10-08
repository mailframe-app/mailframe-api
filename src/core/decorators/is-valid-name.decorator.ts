import {
	registerDecorator,
	ValidationOptions,
	ValidatorConstraint,
	ValidatorConstraintInterface
} from 'class-validator'

export interface NameValidationOptions {
	minLength?: number
	maxLength?: number
	allowMultipleSpaces?: boolean
	allowLeadingTrailingSpaces?: boolean
	customForbiddenChars?: string[]
}

const DEFAULT_FORBIDDEN_CHARS = [
	'<',
	'>',
	'&',
	'"',
	"'",
	'/',
	'\\',
	'|',
	'*',
	'?',
	':',
	';',
	'=',
	'+',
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
	'}',
	'(',
	')'
]

@ValidatorConstraint({ async: false })
export class IsValidNameConstraint implements ValidatorConstraintInterface {
	validate(name: string, args?: any): boolean {
		if (!name || typeof name !== 'string') {
			return false
		}

		const options: NameValidationOptions =
			(args?.constraints?.[0] as NameValidationOptions) || {}
		const {
			minLength = 2,
			maxLength = 50,
			allowMultipleSpaces = false,
			allowLeadingTrailingSpaces = false,
			customForbiddenChars = DEFAULT_FORBIDDEN_CHARS
		} = options

		// Проверка на пустое имя после обрезки пробелов
		if (name.trim().length === 0) {
			return false
		}

		// Проверка длины
		const trimmedName = name.trim()
		if (trimmedName.length < minLength || trimmedName.length > maxLength) {
			return false
		}

		// Проверка на запрещенные символы
		const forbiddenRegex = new RegExp(
			`[${customForbiddenChars.map(char => char.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('')}]`
		)
		if (forbiddenRegex.test(name)) {
			return false
		}

		// Проверка на множественные пробелы
		if (!allowMultipleSpaces && /\s{2,}/.test(name)) {
			return false
		}

		// Проверка на пробелы в начале/конце
		if (!allowLeadingTrailingSpaces && name !== name.trim()) {
			return false
		}

		return true
	}

	defaultMessage(): string {
		return 'Поле содержит недопустимые символы или неправильно отформатировано'
	}
}

export function IsValidName(
	options?: NameValidationOptions,
	validationOptions?: ValidationOptions
) {
	return function (object: object, propertyName: string) {
		registerDecorator({
			target: object.constructor,
			propertyName: propertyName,
			options: validationOptions,
			constraints: [options],
			validator: IsValidNameConstraint
		})
	}
}
