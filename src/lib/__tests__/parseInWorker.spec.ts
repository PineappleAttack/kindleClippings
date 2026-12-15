import { afterEach, describe, expect, it, vi } from 'vitest'
import { parseInWorker } from '../parseInWorker'

const TEXT =
  'Faust (Goethe)\n- Ihre Markierung bei Position 1-2 | Hinzugefügt am Montag, 1. Januar 2024 10:00:00\n\nHallo\n==========\n'

afterEach(() => vi.unstubAllGlobals())

describe('parseInWorker', () => {
  it('wertet ohne Worker-Unterstützung im Hauptthread aus', async () => {
    vi.stubGlobal('Worker', undefined)
    expect((await parseInWorker(TEXT)).books).toHaveLength(1)
  })

  it('nimmt das Ergebnis des Workers und beendet ihn', async () => {
    const terminate = vi.fn<() => void>()
    const result = { books: [], entryCount: 7, skipped: 0 }
    class FakeWorker {
      onmessage: ((e: MessageEvent) => void) | null = null
      terminate = terminate
      postMessage() {
        queueMicrotask(() => this.onmessage?.({ data: { ok: true, result } } as MessageEvent))
      }
    }
    vi.stubGlobal('Worker', FakeWorker)
    expect(await parseInWorker(TEXT)).toBe(result)
    expect(terminate).toHaveBeenCalled()
  })

  it('fällt auf den Hauptthread zurück, wenn der Worker nicht lädt', async () => {
    class BrokenWorker {
      onerror: ((e: ErrorEvent) => void) | null = null
      terminate() {}
      postMessage() {
        queueMicrotask(() => this.onerror?.({ preventDefault() {} } as ErrorEvent))
      }
    }
    vi.stubGlobal('Worker', BrokenWorker)
    expect((await parseInWorker(TEXT)).books).toHaveLength(1)
  })

  it('meldet Fehler aus dem Worker', async () => {
    class FailingWorker {
      onmessage: ((e: MessageEvent) => void) | null = null
      terminate() {}
      postMessage() {
        queueMicrotask(() =>
          this.onmessage?.({ data: { ok: false, message: 'kaputt' } } as MessageEvent),
        )
      }
    }
    vi.stubGlobal('Worker', FailingWorker)
    await expect(parseInWorker(TEXT)).rejects.toThrow('kaputt')
  })
})
