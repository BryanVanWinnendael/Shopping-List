import { request, toUrl } from "@/lib/http"
import { showError } from "@/lib/toast"

jest.mock("@/lib/toast", () => ({ showError: jest.fn() }))
jest.mock("@/lib/session", () => ({ getSession: () => ({ id: "session", user: "Zoë" }) }))

const answer = (status: number, body?: unknown) =>
    ({ ok: status < 400, status, json: async () => body ?? JSON.parse("<html>") }) as Response

const fetchMock = jest.fn()

beforeEach(() => {
    jest.clearAllMocks()
    global.fetch = fetchMock
    jest.spyOn(console, "warn").mockImplementation(() => {})
})

it("builds the address", () => {
    expect(toUrl("/recipes")).toBe("https://test/api/recipes")
    expect(toUrl("recipes", { page: 1, tag: ["a b", "c"], empty: undefined, none: null })).toBe(
        "https://test/api/recipes?page=1&tag=a%20b&tag=c"
    )
})

it("sends JSON and says who asks", async () => {
    fetchMock.mockResolvedValue(answer(200, { data: [1] }))
    await expect(request({ url: "/recipes", method: "POST", body: { name: "x" } })).resolves.toEqual([1])

    const [, options] = fetchMock.mock.lastCall!
    expect(options).toMatchObject({ method: "POST", body: '{"name":"x"}' })
    expect(options.headers).toMatchObject({ "Content-Type": "application/json", "X-User": "Zo%C3%AB" })
})

it("lets a form choose its own content type", async () => {
    fetchMock.mockResolvedValue(answer(200, { data: true }))
    const body = new FormData()
    await request({ url: "/storage", method: "POST", body })

    const [, options] = fetchMock.mock.lastCall!
    expect(options.body).toBe(body)
    expect(options.headers).not.toHaveProperty("Content-Type")
})

it("gives the code of the server, or one for the status", async () => {
    const onError = jest.fn()
    fetchMock.mockResolvedValueOnce(answer(400, { code: "not_found", error: "gone" }))
    await expect(request({ url: "/a" }, onError)).resolves.toBeNull()
    fetchMock.mockResolvedValueOnce(answer(500))
    await request({ url: "/a" }, onError)
    fetchMock.mockRejectedValueOnce(new TypeError("Network request failed"))
    await request({ url: "/a" }, onError)

    expect(onError.mock.calls.flat()).toEqual(["not_found", "internal", "offline"])
})

it("shows a toast when it gets a title", async () => {
    fetchMock.mockResolvedValue(answer(404))
    await request({ url: "/a" }, "Couldn't load it")
    expect(showError).toHaveBeenCalledWith("Couldn't load it", "not_found")
})

describe("stopping", () => {
    const untilStopped = (_url: string, { signal }: RequestInit) =>
        new Promise((_resolve, reject) => {
            if (signal!.aborted) reject(new Error("Aborted"))
            signal!.addEventListener("abort", () => reject(new Error("Aborted")))
        })

    it("gives up after a while", async () => {
        fetchMock.mockImplementation(untilStopped)
        const onError = jest.fn()
        await request({ url: "/a", timeout: 10 }, onError)
        expect(onError).toHaveBeenCalledWith("timeout")
    })

    it("is quiet when the app itself stops it", async () => {
        fetchMock.mockImplementation(untilStopped)
        const controller = new AbortController()
        const onError = Object.assign(jest.fn(), { signal: controller.signal })
        const asked = request({ url: "/a" }, onError)
        controller.abort()
        await expect(asked).resolves.toBeNull()
        expect(onError).not.toHaveBeenCalled()
    })
})
