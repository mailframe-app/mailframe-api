import { Module } from '@nestjs/common'
import { ScheduleModule } from '@nestjs/schedule'

import { TAGS_CONTROLLERS } from './controllers'
import { TagsCleanupService } from './services'
import { TAGS_USECASES } from './usecase'

@Module({
	imports: [ScheduleModule.forRoot()],
	controllers: [...TAGS_CONTROLLERS],
	providers: [...TAGS_USECASES, TagsCleanupService]
})
export class TagsModule {}
