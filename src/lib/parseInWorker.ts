import { parseClippings, type ParseResult } from './parseClippings'

export interface ParseWorkerRequest {
  text: string
}

export type ParseWorkerResponse = { ok: true; result: ParseResult } | { ok: false; message: string }

/**
 * Wertet Clippings-Text in einem Web Worker aus, damit die Oberfläche bei großen Dateien nicht
 * stockt. Ohne Worker-Unterstützung oder wenn sich der Worker nicht starten lässt, wird im
 * Hauptthread ausgewertet.
 */
export function parseInWorker(text: string): Promise<ParseResult> {
  if (typeof Worker === 'undefined') return Promise.resolve(parseClippings(text))

  return new Promise<ParseResult>((resolve, reject) => {
    let worker: Worker
    try {
      worker = new Worker(new URL('./parse.worker.ts', import.meta.url), { type: 'module' })
    } catch {
      resolve(parseClippings(text))
      return
    }
    worker.onmessage = (event: MessageEvent<ParseWorkerResponse>) => {
      worker.terminate()
      if (event.data.ok) resolve(event.data.result)
      else reject(new Error(event.data.message))
    }
    // Der Worker ließ sich nicht laden (z. B. durch eine Richtlinie blockiert): Hauptthread nutzen.
    worker.onerror = (event) => {
      event.preventDefault()
      worker.terminate()
      try {
        resolve(parseClippings(text))
      } catch (error) {
        reject(error instanceof Error ? error : new Error(String(error)))
      }
    }
    worker.postMessage({ text } satisfies ParseWorkerRequest)
  })
}
