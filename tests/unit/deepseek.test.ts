import { afterEach, describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))

import { AiError, askJson, withUploadedPdf } from "@/lib/ai/deepseek"

const signal = new AbortController().signal
const answer = (content: string, finish_reason = "stop") => Response.json({ choices: [{ finish_reason, message: { content } }] })
const ask = () => askJson({ apiKey: "k", system: "Answer in json.", content: "hi", maxTokens: 100, signal, retryDelayMs: 0 })

function stubFetch(...replies: (Response | Error)[]) {
  const mock = vi.fn<(url: string, init: RequestInit) => Promise<Response>>()
  for (const r of replies) {
    if (r instanceof Error) mock.mockRejectedValueOnce(r)
    else mock.mockResolvedValueOnce(r)
  }
  vi.stubGlobal("fetch", mock)
  return mock
}

afterEach(() => vi.unstubAllGlobals())

describe("askJson", () => {
  it("asks for JSON without thinking and parses the answer", async () => {
    const mock = stubFetch(answer('{"a":1}'))
    await expect(ask()).resolves.toEqual({ a: 1 })
    const [url, init] = mock.mock.calls[0]!
    expect(url).toBe("https://api.deepseek.com/chat/completions")
    expect(new Headers(init.headers).get("authorization")).toBe("Bearer k")
    expect(JSON.parse(String(init.body))).toMatchObject({
      model: "deepseek-flash",
      thinking: { type: "disabled" },
      response_format: { type: "json_object" },
      max_tokens: 100,
    })
  })

  it("tries once more after a blank answer, a busy server or a lost connection", async () => {
    for (const first of [answer("   "), new Response("busy", { status: 503 }), new TypeError("fetch failed")]) {
      const mock = stubFetch(first, answer('{"a":1}'))
      await expect(ask()).resolves.toEqual({ a: 1 })
      expect(mock).toHaveBeenCalledTimes(2)
    }
  })

  it("says what went wrong, and doesn't repeat a request that can't work", async () => {
    for (const [status, kind] of [[401, "setup"], [402, "setup"], [400, "refused"], [422, "refused"]] as const) {
      const mock = stubFetch(new Response('{"error":{"message":"why"}}', { status }))
      const error = await ask().catch((e: unknown) => e)
      expect(error).toBeInstanceOf(AiError)
      expect(error).toMatchObject({ kind })
      expect((error as Error).message).toContain("why")
      expect(mock).toHaveBeenCalledTimes(1)
    }
  })

  it("reports cut-off and broken answers", async () => {
    stubFetch(answer('{"a":', "length"))
    await expect(ask()).rejects.toMatchObject({ kind: "too_long" })
    stubFetch(answer("{oops"), answer("{oops"))
    await expect(ask()).rejects.toMatchObject({ kind: "bad_answer" })
  })

  it("reports a timeout", async () => {
    stubFetch(new Error("aborted"))
    await expect(
      askJson({ apiKey: "k", system: "json", content: "hi", maxTokens: 1, signal: AbortSignal.abort(), retryDelayMs: 0 }),
    ).rejects.toMatchObject({ kind: "timeout" })
  })
})

describe("withUploadedPdf", () => {
  const pdf = new Uint8Array([37, 80, 68, 70])

  it("uploads with a one-hour expiry and deletes the file, also when reading fails", async () => {
    for (const fails of [false, true]) {
      const mock = stubFetch(Response.json({ id: "file-api-1" }), Response.json({ deleted: true }))
      const run = withUploadedPdf("k", pdf, signal, async (id) => {
        if (fails) throw new Error("no")
        return id
      })
      if (fails) await expect(run).rejects.toThrow("no")
      else await expect(run).resolves.toBe("file-api-1")
      const form = mock.mock.calls[0]![1].body as FormData
      expect([...form.keys()].indexOf("purpose")).toBeLessThan([...form.keys()].indexOf("file"))
      expect(form.get("purpose")).toBe("text_recognition")
      expect(form.get("expires_after[seconds]")).toBe("3600")
      expect(mock.mock.calls[1]).toMatchObject(["https://api.deepseek.com/files/file-api-1", { method: "DELETE" }])
    }
  })
})
