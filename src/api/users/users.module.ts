import { Module } from '@nestjs/common'

import { ContactFieldsModule } from '@/api/contacts/fields/fields.module'

import { PostRegistrationService } from './post-registration.service'

@Module({
	imports: [ContactFieldsModule],
	providers: [PostRegistrationService],
	exports: [PostRegistrationService]
})
export class UsersModule {}
