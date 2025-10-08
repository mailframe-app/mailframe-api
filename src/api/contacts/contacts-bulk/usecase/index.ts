import { BulkAddToGroupsUsecase } from './BulkAddToGroups.usecase'
import { BulkCreateContactsUsecase } from './BulkCreateContacts.usecase'
import { BulkRemoveFromGroupsUsecase } from './BulkRemoveFromGroups.usecase'
import { BulkRestoreUsecase } from './BulkRestore.usecase'
import { BulkSoftDeleteUsecase } from './BulkSoftDelete.usecase'
import { BulkUpdateFieldUsecase } from './BulkUpdateField.usecase'
import { BulkUpsertContactsUsecase } from './BulkUpsertContacts.usecase'

export const BULK_USECASES = [
	BulkUpdateFieldUsecase,
	BulkAddToGroupsUsecase,
	BulkRemoveFromGroupsUsecase,
	BulkSoftDeleteUsecase,
	BulkRestoreUsecase,
	BulkCreateContactsUsecase,
	BulkUpsertContactsUsecase
]
