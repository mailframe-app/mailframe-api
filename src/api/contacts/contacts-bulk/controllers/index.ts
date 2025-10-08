import { BulkAddToGroupsController } from './bulk-add-to-groups.controller'
import { BulkCreateContactsController } from './bulk-create-contacts.controller'
import { BulkRemoveFromGroupsController } from './bulk-remove-from-groups.controller'
import { BulkRestoreController } from './bulk-restore.controller'
import { BulkSoftDeleteController } from './bulk-soft-delete.controller'
import { BulkUpdateFieldController } from './bulk-update-field.controller'

export const BULK_CONTROLLERS = [
	BulkUpdateFieldController,
	BulkAddToGroupsController,
	BulkRemoveFromGroupsController,
	BulkSoftDeleteController,
	BulkRestoreController,
	BulkCreateContactsController
]
