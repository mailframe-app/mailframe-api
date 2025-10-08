import { Module } from '@nestjs/common'

import { AccountModule } from './account/account.module'
import { AnalyticsModule } from './analytics/analytics.module'
import { AuthModule } from './auth/auth.module'
import { ExternalModule } from './auth/external/external.module'
import { MfaModule } from './auth/mfa/mfa.module'
import { BlocksModule } from './blocks/blocks.module'
import { CampaignsModule } from './campaigns/campaigns.module'
import { ContactsModule } from './contacts/contacts.module'
import { ProfileModule } from './profile/profile.module'
import { SessionModule } from './session/session.module'
import { SettingsModule } from './settings/settings.module'
import { StorageModule } from './storage/storage.module'
import { TagsModule } from './tags/tags.module'
import { TemplatesModule } from './templates/templates.module'
import { TrackModule } from './track/track.module'

@Module({
	controllers: [],
	providers: [],
	imports: [
		AuthModule,
		MfaModule,
		ExternalModule,
		AccountModule,
		SessionModule,
		ProfileModule,
		SettingsModule,
		StorageModule,
		ContactsModule,
		BlocksModule,
		TemplatesModule,
		TagsModule,
		TrackModule,
		CampaignsModule,
		AnalyticsModule
	]
})
export class ApiModule {}
