import { HttpError } from './db'

export const MAX_RESUME_BYTES = 4 * 1024 * 1024

export async function parseResume(filename: string, data: Uint8Array): Promise<{ mime: string; text: string }> {
  const ext = filename.toLowerCase().split('.').pop()
  const startsWith = (sig: string) => Buffer.from(data.subarray(0, sig.length)).toString('latin1') === sig
  try {
    if (ext === 'pdf' && startsWith('%PDF')) {
      const { extractText, getDocumentProxy } = await import('unpdf')
      // unpdf transfers the buffer it is given, so hand it a copy.
      const { text } = await extractText(await getDocumentProxy(data.slice()), { mergePages: true })
      return { mime: 'application/pdf', text }
    }
    if (ext === 'docx' && startsWith('PK')) {
      const mammoth = (await import('mammoth')).default
      const { value } = await mammoth.extractRawText({ buffer: Buffer.from(data) })
      return { mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', text: value }
    }
  } catch {
    throw new HttpError(400, 'We could not read that file. Is it password-protected or damaged?')
  }
  throw new HttpError(400, 'Please upload a PDF or Word (.docx) file.')
}
