import { AddSelectFieldOptionUsecase } from './AddSelectFieldOption/AddSelectFieldOption.usecase'
import { AnalyzeTextFieldValuesUsecase } from './AnalyzeTextFieldValues/AnalyzeTextFieldValues.usecase'
import { ConvertTextToSelectFieldUsecase } from './ConvertTextToSelectField/ConvertTextToSelectField.usecase'
import { ValidateSelectFieldValueUsecase } from './ValidateSelectFieldValue/ValidateSelectFieldValue.usecase'

export const SELECT_USECASES = [
	ValidateSelectFieldValueUsecase,
	AnalyzeTextFieldValuesUsecase,
	ConvertTextToSelectFieldUsecase,
	AddSelectFieldOptionUsecase
]
