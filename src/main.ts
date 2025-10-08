import {
	ClassSerializerInterceptor,
	ValidationPipe,
	VersioningType
} from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { NestFactory, Reflector } from '@nestjs/core'
import { NestExpressApplication } from '@nestjs/platform-express'
import { json, urlencoded } from 'express'
import { PinoLogger } from 'nestjs-pino'
import { join } from 'path'

import { AppModule } from './app.module'
import {
	getCorsConfig,
	getValidationPipeConfig,
	setupRedoc,
	setupSwagger
} from './config'
import { LogInterceptor } from './libs/logging/interceptors/logging.interceptor'

async function bootstrap() {
	const app = await NestFactory.create<NestExpressApplication>(AppModule)
	// app.use(helmet()) // Helmet настраивать позже
	app.use(json({ limit: '50mb' }))
	app.use(urlencoded({ extended: true, limit: '50mb' }))

	app.useStaticAssets(join(__dirname, '..', 'public'))
	app.setGlobalPrefix('api')
	app.enableVersioning({
		type: VersioningType.URI,
		defaultVersion: '1'
	})

	const config = app.get(ConfigService)
	const logger: PinoLogger = await app.resolve(PinoLogger)

	app.useGlobalInterceptors(
		new ClassSerializerInterceptor(app.get(Reflector)),
		app.get(LogInterceptor)
	)

	app.useGlobalPipes(new ValidationPipe(getValidationPipeConfig()))

	app.enableCors(getCorsConfig(config))

	setupSwagger(app)
	await setupRedoc(app)

	const port = config.getOrThrow<number>('APPLICATION_PORT')
	const host = config.getOrThrow<string>('APPLICATION_URL')

	try {
		await app.listen(port)

		logger.info(`🚀 Server is running at: ${host}`)
		logger.info(`📄 Documentation is available at: ${host}/api/docs`)
		logger.info(`📄 Redoc is available at: ${host}/api/redoc`)
		logger.info(`🔥 BullMQ is running at: ${host}/api/bullmq`)
	} catch (error: any) {
		logger.error(
			{ err: error as Error },
			`❌ Failed to start server: ${(error as Error).message}`
		)
		process.exit(1)
	}
}
void bootstrap()
