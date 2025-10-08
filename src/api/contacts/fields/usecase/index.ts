import { CleanupDeletedFieldsUsecase } from './CleanupDeletedFields/CleanupDeletedFields.usecase'
import { CreateCustomFieldUsecase } from './CreateCustomField/CreateCustomField.usecase'
import { DeleteCustomFieldUsecase } from './DeleteCustomField/DeleteCustomField.usecase'
import { GetColumnValuesUsecase } from './GetColumnValues/GetColumnValues.usecase'
import { GetContactFieldsUsecase } from './GetContactFields/GetContactFields.usecase'
import { GetDeletedFieldsUsecase } from './GetDeletedFields/GetDeletedFields.usecase'
import { InitializeUserContactFieldsUsecase } from './InitializeUserContactFields/InitializeUserContactFields.usecase'
import { PermanentDeleteFieldUsecase } from './PermanentDeleteField/PermanentDeleteField.usecase'
import { ReorderFieldsUsecase } from './ReorderFields/ReorderFields.usecase'
import { RestoreFieldUsecase } from './RestoreField/RestoreField.usecase'
import { UpdateFieldDefinitionUsecase } from './UpdateFieldDefinition/UpdateFieldDefinition.usecase'

export const FIELDS_USERCASE = [
	CleanupDeletedFieldsUsecase,
	DeleteCustomFieldUsecase,
	CreateCustomFieldUsecase,
	GetColumnValuesUsecase,
	GetContactFieldsUsecase,
	GetDeletedFieldsUsecase,
	InitializeUserContactFieldsUsecase,
	PermanentDeleteFieldUsecase,
	ReorderFieldsUsecase,
	UpdateFieldDefinitionUsecase,
	RestoreFieldUsecase
]
