export interface YandexProfile {
	id: string
	login: string
	client_id: string
	psuid?: string
	emails?: string[]
	default_email?: string
	is_avatar_empty: boolean
	default_avatar_id?: string
	first_name?: string
	last_name?: string
	display_name: string
	real_name?: string
	sex: string
	default_phone?: string
	access_token: string
	refresh_token?: string
}
