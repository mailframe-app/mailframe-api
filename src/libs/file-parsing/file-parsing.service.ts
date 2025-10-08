import { BadRequestException, Injectable } from '@nestjs/common'
import * as csv from 'csv-parser'
import { Readable } from 'stream'
import * as xlsx from 'xlsx'

@Injectable()
export class FileParsingService {
	async getHeaders(buffer: Buffer, mimetype: string): Promise<string[]> {
		if (mimetype === 'text/csv') {
			return this.readCsvHeaders(buffer)
		}

		const excelMimeTypes = [
			'application/vnd.ms-excel',
			'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
		]
		if (excelMimeTypes.includes(mimetype)) {
			return this.readExcelHeaders(buffer)
		}

		throw new BadRequestException(`Неподдерживаемый тип файла: ${mimetype}`)
	}

	async getData(
		buffer: Buffer,
		mimetype: string
	): Promise<Record<string, string>[]> {
		if (mimetype === 'text/csv') {
			return this.parseCsv(buffer)
		}

		const excelMimeTypes = [
			'application/vnd.ms-excel',
			'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
		]
		if (excelMimeTypes.includes(mimetype)) {
			return this.parseXlsx(buffer)
		}

		throw new BadRequestException(`Неподдерживаемый тип файла: ${mimetype}`)
	}

	private readCsvHeaders(buffer: Buffer): Promise<string[]> {
		return new Promise((resolve, reject) => {
			const stream = Readable.from(buffer)
			stream
				.pipe(csv({ mapHeaders: ({ header }) => header.trim() }))
				.on('headers', (h: string[]) => {
					stream.destroy() // Нам нужны только заголовки
					resolve(h)
				})
				.on('data', () => {}) // Не обрабатываем данные
				.on('error', err => reject(err))
		})
	}

	private readExcelHeaders(buffer: Buffer): Promise<string[]> {
		const workbook = xlsx.read(buffer, { type: 'buffer' })
		const sheetName = workbook.SheetNames[0]
		const worksheet = workbook.Sheets[sheetName]
		const headers = xlsx.utils.sheet_to_json(worksheet, {
			header: 1,
			range: 0
		})[0] as string[]
		return Promise.resolve(headers.map(h => h.toString().trim()))
	}

	private parseCsv(buffer: Buffer): Promise<Record<string, string>[]> {
		return new Promise((resolve, reject) => {
			const results: Record<string, string>[] = []
			Readable.from(buffer)
				.pipe(csv())
				.on('data', (data: Record<string, string>) =>
					results.push(data)
				)
				.on('end', () => resolve(results))
				.on('error', error => reject(error))
		})
	}

	private parseXlsx(buffer: Buffer): Promise<Record<string, string>[]> {
		const workbook = xlsx.read(buffer, { type: 'buffer' })
		const sheetName = workbook.SheetNames[0]
		const worksheet = workbook.Sheets[sheetName]
		const data = xlsx.utils.sheet_to_json<Record<string, string>>(worksheet)
		return Promise.resolve(data)
	}
}
