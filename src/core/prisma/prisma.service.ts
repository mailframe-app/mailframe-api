import {
	Injectable,
	type OnModuleDestroy,
	type OnModuleInit
} from '@nestjs/common'
import { PrismaClient } from 'database/generated/client'
import { PinoLogger } from 'nestjs-pino'

@Injectable()
export class PrismaService
	extends PrismaClient
	implements OnModuleInit, OnModuleDestroy
{
	constructor(private readonly logger: PinoLogger) {
		super()
	}

	public async onModuleInit() {
		this.logger.info('🔄 Initializing database connection...')

		try {
			await this.$connect()
			this.logger.info('✅ Database connection established successfully.')
		} catch (error) {
			this.logger.fatal(
				'❌ Failed to establish database connection.',
				error
			)
			throw error
		}
	}

	public async onModuleDestroy() {
		this.logger.info('🔻 Closing database connection...')

		try {
			await this.$disconnect()
			this.logger.info('🟢 Database connection closed successfully.')
		} catch (error) {
			this.logger.fatal(
				'⚠️ Error occurred while closing the database connection.',
				error
			)
			throw error
		}
	}
}
