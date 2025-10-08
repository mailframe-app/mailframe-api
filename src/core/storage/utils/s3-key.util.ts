export function buildS3Key(parts: (string | undefined | null)[]): string {
	return parts
		.filter(part => !!part)
		.map(part => String(part).replace(/^\/+/g, '').replace(/\/+$/g, ''))
		.join('/')
}

export function extractKeyFromUrl(
	fileUrl: string,
	bucketName: string,
	endpoint?: string
): string | null {
	if (!fileUrl) return null
	try {
		const url = new URL(fileUrl)
		const pathParts = url.pathname
			.split('/')
			.filter(part => part.length > 0)
		if (endpoint) {
			if (pathParts.length >= 2 && pathParts[0] === bucketName) {
				return pathParts.slice(1).join('/')
			}
		} else {
			if (pathParts.length >= 1) {
				return pathParts.join('/')
			}
		}
		return null
	} catch {
		return null
	}
}
