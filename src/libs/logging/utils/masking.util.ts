import * as redact from 'fast-redact'

const cardFields = ['credit', 'debit', 'creditCard', 'debitCard']

const emailFields = ['primaryEmail', 'secondaryEmail', 'email']

const passwordFields = [
	'password',
	'token',
	'apiKey',
	'apiKeys',
	'secretKey',
	'firstName',
	'lastName',
	'organizationName',
	'senderName',
	'username'
]

const phoneFields = ['homePhone', 'workPhone', 'phone']

const addressFields = ['addressLine1', 'addressLine2', 'address', 'cardAddress']

const httpFields = ['webhookUrl', 'avatar', 'avatar_url']

const uuidFields = []

const sensitiveFields = cardFields.concat(
	emailFields,
	passwordFields,
	phoneFields,
	addressFields,
	uuidFields,
	httpFields
)

export const sensitivePaths = [
	...sensitiveFields,
	...sensitiveFields.map(f => `user.profile.${f}`),
	...sensitiveFields.map(f => `items[*].${f}`)
]

export const redactFn = (
	redact as (opts: object) => (input: unknown) => unknown
)({
	paths: sensitivePaths,
	censor: '[MASKED]'
})

export function safeRedact(val: unknown): unknown {
	if (val && typeof val === 'object') return redactFn(val)
	return val
}
