export interface IStorageService {
	uploadFile(
		file: Express.Multer.File,
		folder?: string
	): Promise<{ key: string; url: string }>
	deleteFile(key: string): Promise<void>
	fileExists(key: string): Promise<boolean>
	downloadFile(key: string): Promise<Buffer>
	uploadFileBuffer(
		buffer: Buffer,
		key: string,
		contentType: string
	): Promise<{ key: string; url: string }>
}
