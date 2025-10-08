import { CreateContactUsecase } from './CreateContact/CreateContact.usecase'
import { DeleteContactUsecase } from './DeleteContact/DeleteContact.usecase'
import { GetContactByIdUsecase } from './GetContactById/GetContactById.usecase'
import { GetContactsUsecase } from './GetContacts/GetContacts.usecase'
import { GetTrashedContactsUsecase } from './GetTrashed/GetTrashedContacts.usecase'
import { PermanentDeleteContactUsecase } from './PermanentDeleteContact/PermanentDeleteContact.usecase'
import { RestoreContactUsecase } from './RestoreContact/RestoreContact.usecase'
import { UpdateContactUsecase } from './UpdateContact/UpdateContact.usecase'

export const BASE_USECASES = [
	CreateContactUsecase,
	GetContactsUsecase,
	GetContactByIdUsecase,
	UpdateContactUsecase,
	DeleteContactUsecase,
	GetTrashedContactsUsecase,
	RestoreContactUsecase,
	PermanentDeleteContactUsecase
]
