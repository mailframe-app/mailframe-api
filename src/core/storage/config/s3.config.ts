import { registerAs } from '@nestjs/config'
import { plainToClass } from 'class-transformer'
import {
	IsNotEmpty,
	IsOptional,
	IsString,
	IsUrl,
	validateSync
} from 'class-validator'

export interface S3Config {
	region: string
	accessKeyId: string
	secretAccessKey: string
	bucketName: string
	endpoint?: string
	publicEndpoint?: string
	forcePathStyle: boolean
}

class EnvironmentVariablesValidator {
	@IsString()
	@IsNotEmpty()
	AWS_REGION: string

	@IsString()
	@IsNotEmpty()
	AWS_ACCESS_KEY_ID: string

	@IsString()
	@IsNotEmpty()
	AWS_SECRET_ACCESS_KEY: string

	@IsString()
	@IsNotEmpty()
	AWS_BUCKET_NAME: string

	@IsOptional()
	@IsUrl({ require_tld: false }) // Allow localhost URLs for MinIO
	AWS_ENDPOINT?: string

	@IsOptional()
	@IsUrl({ require_tld: false }) // Allow localhost URLs for MinIO
	AWS_PUBLIC_ENDPOINT?: string
}

export const S3_CONFIG_KEY = 's3'

export default registerAs(S3_CONFIG_KEY, (): S3Config => {
	const envVars = {
		AWS_REGION: process.env.AWS_REGION,
		AWS_ACCESS_KEY_ID: process.env.AWS_ACCESS_KEY_ID,
		AWS_SECRET_ACCESS_KEY: process.env.AWS_SECRET_ACCESS_KEY,
		AWS_BUCKET_NAME: process.env.AWS_BUCKET_NAME,
		AWS_ENDPOINT: process.env.AWS_ENDPOINT,
		AWS_PUBLIC_ENDPOINT: process.env.AWS_PUBLIC_ENDPOINT
	}

	const validatedConfig = plainToClass(
		EnvironmentVariablesValidator,
		envVars,
		{
			enableImplicitConversion: true
		}
	)

	const errors = validateSync(validatedConfig, {
		skipMissingProperties: false
	})

	if (errors.length > 0) {
		throw new Error(
			`S3 Configuration validation error: ${errors.toString()}`
		)
	}

	return {
		region: validatedConfig.AWS_REGION,
		accessKeyId: validatedConfig.AWS_ACCESS_KEY_ID,
		secretAccessKey: validatedConfig.AWS_SECRET_ACCESS_KEY,
		bucketName: validatedConfig.AWS_BUCKET_NAME,
		endpoint: validatedConfig.AWS_ENDPOINT,
		publicEndpoint: validatedConfig.AWS_PUBLIC_ENDPOINT,
		forcePathStyle: !!validatedConfig.AWS_ENDPOINT
	}
})
