import { Logger, Module } from '@nestjs/common'
import { ConfigModule, ConfigService } from '@nestjs/config'
import { APP_INTERCEPTOR } from '@nestjs/core'
import { Request } from 'express'
import { LoggerErrorInterceptor, LoggerModule } from 'nestjs-pino'

import { loggingLevelSet } from './constants/logging-levels'
import { LogInterceptor } from './interceptors/logging.interceptor'
import { getLogLevel } from './utils/logging.util'
import { sensitivePaths } from './utils/masking.util'

type PinoTransportConfig = {
	targets: { target: string; options: Record<string, unknown> }[]
}

const transportConfigLogger = new Logger('TransportConfig')
function createTransportConfig(
	config: ConfigService,
	nodeEnv: string,
	lokiHost: string | undefined,
	appName: string
): PinoTransportConfig | undefined {
	const prettyTransport = {
		target: 'pino-pretty',
		options: { colorize: nodeEnv === 'development' }
	}

	if (nodeEnv === 'development') {
		if (lokiHost) {
			return {
				targets: [
					// prettyTransport,
					{
						target: 'pino-loki',
						options: {
							batching: true,
							interval: 5,
							host: lokiHost,
							labels: {
								application: appName,
								environment: nodeEnv
							}
						}
					}
				]
			}
		} else {
			return {
				targets: [prettyTransport]
			}
		}
	} else {
		// Production-like environment
		if (lokiHost) {
			try {
				return {
					targets: [
						{
							target: 'pino-loki',
							options: {
								batching: true,
								interval: 5,
								host: lokiHost,
								labels: {
									application: appName,
									environment: nodeEnv
								}
							}
						}
					]
				}
			} catch (err) {
				transportConfigLogger.warn(
					'Failed to configure Loki log transport, falling back to stdout:',
					err instanceof Error ? err.stack : String(err)
				)
				return undefined
			}
		} else {
			transportConfigLogger.warn(
				'LOG_LOKI_URL not set, using stdout for logging'
			)
			return undefined
		}
	}
}

function generateAdditionalRedactPaths(basePaths: string[]): string[] {
	let generatedPaths: string[] = [...basePaths]
	generatedPaths.push('req.headers.authorization')

	const baseWildCards = '*.'
	const baseArrayWildCards = '*[*].'

	for (let i = 1; i <= 6; i += 1) {
		generatedPaths = generatedPaths.concat(
			basePaths.map(val => baseWildCards.repeat(i) + val)
		)
		generatedPaths = generatedPaths.concat(
			basePaths.map(val => baseArrayWildCards.repeat(i) + val)
		)
	}
	return generatedPaths
}

const loggingConfigLogger = new Logger('LoggingConfig')
function logFinalConfiguration(
	logLevel: string,
	nodeEnv: string,
	transport: any,
	platform: string,
	tenant: string,
	customLevels: unknown
): void {
	loggingConfigLogger.log('Logging Configuration:', {
		level: logLevel,
		environment: nodeEnv,
		transport: transport ? JSON.stringify(transport) : 'stdout (default)',
		platform,
		tenant,
		levels: JSON.stringify(customLevels)
	})
}

@Module({
	imports: [
		ConfigModule,
		LoggerModule.forRootAsync({
			imports: [ConfigModule],
			inject: [ConfigService],
			useFactory: (config: ConfigService) => {
				const nodeEnv = config.get<string>('NODE_ENV', 'development')
				const lokiHost = config.get<string>('LOG_LOKI_URL')
				const appName = config.get<string>('APP_NAME', 'temply-api')

				const finalSensitivePaths =
					generateAdditionalRedactPaths(sensitivePaths)
				const transportConfig = createTransportConfig(
					config,
					nodeEnv,
					lokiHost,
					appName
				)

				const currentLogLevel = getLogLevel(config)
				const platform = config.get<string>(
					'HOSTING_PLATFORM',
					'Docker'
				)
				const tenant = config.get<string>('TENANT', 'OS')

				if (!config.get<boolean>('LOG_SILENT', false)) {
					logFinalConfiguration(
						currentLogLevel,
						nodeEnv,
						transportConfig,
						platform,
						tenant,
						loggingLevelSet
					)
				}

				return {
					exclude: [],
					assignResponse: true,
					pinoHttp: {
						useOnlyCustomLevels: true,
						customLevels: loggingLevelSet,
						level: currentLogLevel,
						redact: {
							paths: finalSensitivePaths,
							censor: () => '[MASKED]'
						},
						base: {
							pid: process.pid,
							serviceVersion: config.get<string>(
								'npm_package_version',
								'0.0.0'
							),
							platform,
							tenant
						},
						transport: transportConfig,
						autoLogging:
							nodeEnv !== 'test'
								? {
										ignore: (req: Request) =>
											req.url.startsWith('/api/bullmq')
									}
								: false,
						customProps: (req: Request) => ({
							traceId: req.traceId
						})
					}
				}
			}
		})
	],
	providers: [
		LogInterceptor,
		{ provide: APP_INTERCEPTOR, useClass: LoggerErrorInterceptor }
	],
	exports: [LoggerModule, LogInterceptor]
})
export class LoggingModule {}
