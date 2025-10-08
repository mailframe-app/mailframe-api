export const COMMON_RESPONSES = {
	UNAUTHORIZED: {
		status: 401,
		description:
			'Пользователь не авторизован. Требуется валидный токен сессии.',
		examples: {
			'Ошибка авторизации': {
				summary: 'Токен отсутствует или недействителен',
				value: {
					message: 'Unauthorized',
					statusCode: 401
				}
			}
		}
	},
	BAD_REQUEST: {
		status: 400,
		description: 'Некорректный запрос. Проверьте тело запроса и параметры.',
		examples: {
			'Ошибка валидации': {
				summary: 'Неверный формат данных',
				value: {
					message: 'Bad Request Exception',
					statusCode: 400
				}
			}
		}
	}
}

export const COMMON_HEADERS = {
	SESSION_TOKEN: {
		name: 'X-Session-Token',
		description: 'Токен сессии пользователя, полученный при авторизации',
		required: true,
		example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'
	}
}
