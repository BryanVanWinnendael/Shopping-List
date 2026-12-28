import { gzip } from "pako"
import { readBody, toLogEntries } from "@/features/logs/logView"
import { Trace } from "@/types/generated/models/trace"

const compress = (text: string) => btoa(String.fromCharCode(...gzip(text)))

const trace = (changes: object = {}) =>
    ({
        traceId: "t1",
        sessionId: "s1",
        user: "Anna",
        roots: [
            {
                spanId: "1",
                service: "API Gateway",
                request: { path: "/api/recipes?page=1", httpMethod: "GET", text: "", dateTime: "2026-01-01T10:00:01Z" },
                response: { statusCode: 500, durationMs: 400, error: true, dateTime: "2026-01-01T10:00:01.123456789Z" },
                children: [
                    {
                        spanId: "2",
                        service: "Recipes µS",
                        response: {
                            statusCode: 500,
                            durationMs: 300,
                            error: true,
                            dateTime: "2026-01-01T10:00:01.100Z",
                            responseBodyCompressed: compress('{"error":"disk is full"}'),
                        },
                    },
                ],
            },
        ],
        ...changes,
    }) as unknown as Trace

it("reads a request with every service that worked on it", () => {
    const [entry] = toLogEntries([trace()])

    expect(entry).toMatchObject({
        title: "/recipes",
        params: [["page", "1"]],
        service: "Recipes",
        status: 500,
        error: true,
        errorText: "disk is full",
        duration: 400,
    })
    expect(entry.steps.map(({ depth, offset }) => [depth, offset])).toEqual([
        [0, 0],
        [1, 77],
    ])
})

it("takes the user from the rest of the session, and null from an old app", () => {
    const entries = toLogEntries([trace(), trace({ user: "" }), trace({ user: "", sessionId: "s2" })])
    expect(entries.map(({ user }) => user)).toEqual(["Anna", "Anna", null])
})

it("doesn't work out a trace again", () => {
    const same = trace()
    expect(toLogEntries([same])[0]).toBe(toLogEntries([same])[0])
})

it("survives broken logs", () => {
    jest.spyOn(console, "error").mockImplementation(() => {})
    expect(toLogEntries([trace({ roots: null })])).toEqual([])
    expect(readBody("not compressed")).toBeNull()
})
