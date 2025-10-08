import { lookup } from 'mime-types'

export function getContentTypeByFilename(filename: string): string | undefined {
	const mime = lookup(filename)
	if (mime) return mime

	const ext = filename.split('.').pop()?.toLowerCase()
	switch (ext) {
		case 'jpg':
		case 'jpeg':
			return 'image/jpeg'
		case 'png':
			return 'image/png'
		case 'gif':
			return 'image/gif'
		case 'webp':
			return 'image/webp'
		case 'pdf':
			return 'application/pdf'
		case 'doc':
			return 'application/msword'
		case 'docx':
			return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
		case 'xls':
			return 'application/vnd.ms-excel'
		case 'xlsx':
			return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
		default:
			return undefined
	}
}
