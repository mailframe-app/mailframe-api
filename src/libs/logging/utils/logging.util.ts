import { Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'

import { loggingLevelArr } from '../constants/logging-levels'

const logger = new Logger('LoggingUtils')

export function getLogLevel(config: ConfigService): string {
	const logLevel = config.get<string>('LOG_LEVEL', 'info')
	if (!loggingLevelArr.includes(logLevel)) {
		logger.warn(
			`${logLevel} is not a valid log level of ${loggingLevelArr.join(', ')}. Falling back to info level.`
		)
		return 'info'
	}
	return logLevel
}
