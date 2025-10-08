import { CreateFieldController } from './create-field.controller'
import { DeleteFieldController } from './delete-field.controller'
import { GetColumnValuesController } from './get-column-values.controller'
import { GetDeletedFieldsController } from './get-deleted-fields.controller'
import { GetFieldsController } from './get-fields.controller'
import { PermanentDeleteFieldController } from './permanent-delete-field.controller'
import { ReorderFieldsController } from './reorder-fields.controller'
import { RestoreFieldController } from './restore-field.controller'
import { UpdateFieldController } from './update-field.controller'

export const FIELDS_CONTROLLERS = [
	CreateFieldController,
	GetFieldsController,
	GetColumnValuesController,
	ReorderFieldsController,
	GetDeletedFieldsController,
	RestoreFieldController,
	DeleteFieldController,
	PermanentDeleteFieldController,
	UpdateFieldController
]
