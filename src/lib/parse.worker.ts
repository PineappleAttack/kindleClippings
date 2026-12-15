import { parseClippings } from './parseClippings'
import type { ParseWorkerRequest, ParseWorkerResponse } from './parseInWorker'

// Läuft im Web Worker: wertet den Text aus, ohne die Oberfläche zu blockieren.
self.onmessage = (event: MessageEvent<ParseWorkerRequest>) => {
  let response: ParseWorkerResponse
  try {
    response = { ok: true, result: parseClippings(event.data.text) }
  } catch (error) {
    response = { ok: false, message: error instanceof Error ? error.message : String(error) }
  }
  self.postMessage(response)
}
