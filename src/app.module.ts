import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { APP_FILTER } from '@nestjs/core'
import { ScheduleModule } from '@nestjs/schedule'

import { ApiModule } from './api/api.module'
import { CoreModule } from './core/core.module'
import { AllExceptionsFilter } from './core/filters/all-exceptions.filter'
import { IS_DEV_ENV } from './core/utils/isDev.util'
import { LibsModule } from './libs/libs.module'
import { TraceIdMiddleware } from './libs/logging/middleware/trace-id.middleware'

@Module({
	imports: [
		ConfigModule.forRoot({
			isGlobal: true,
			ignoreEnvFile: !IS_DEV_ENV
		}),
		ScheduleModule.forRoot(),
		ApiModule,
		CoreModule,
		LibsModule
	],
	providers: [
		{
			provide: APP_FILTER,
			useClass: AllExceptionsFilter
		}
	]
})
export class AppModule implements NestModule {
	configure(consumer: MiddlewareConsumer) {
		consumer.apply(TraceIdMiddleware).forRoutes('*')
	}
}
