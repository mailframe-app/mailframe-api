interface PublicUrlConfig {
	endpoint: string
	publicEndpoint?: string
	region: string
}

export function getPublicUrl(
	bucket: string,
	key: string,
	config: PublicUrlConfig
): string {
	if (config.publicEndpoint) {
		return `${config.publicEndpoint.replace(/\/$/, '')}/${bucket}/${key.replace(/^\//, '')}`
	}
	return `https://${bucket}.s3.${config.region}.amazonaws.com/${key.replace(/^\//, '')}`
}
