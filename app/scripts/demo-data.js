// Fills the local app with example data, for screenshots.
//
// Start the services with .\run-demo.bat first. They get files of their own then, so your own recipes stay as they are.
//
// node scripts/demo-data.js          everything
// node scripts/demo-data.js list     only the list
// node scripts/demo-data.js empty    an empty list, which shows the suggestions
// node scripts/demo-data.js logs     only the logs, without the requests of the app since then

const { randomUUID } = require("crypto")
const requests = require("./demo/logs")
const photo = require("./demo/photo")
const recipes = require("./demo/recipes")
const env = require("dotenv").config({ quiet: true }).parsed

const USER = "Bryan"
// Directly to the service, because the gateway would log these requests too.
const LOGS_URL = "http://localhost:3002/api/logs"
const LOCAL_ADDRESS = /^(localhost|127\.|10\.|192\.168\.)/

const listProducts = [
    ["Milk", "dairy"],
    ["Greek yoghurt", "dairy"],
    ["Bananas", "fruit/vegetables"],
    ["Strawberries", "fruit/vegetables"],
    ["Sourdough bread", "bread"],
    ["Orange juice", "drinks"],
    ["Coffee beans", "breakfast"],
    ["2 avocados", "fruit/vegetables", "Chickpea tacos"],
    ["400 g chickpeas", "preserved", "Chickpea tacos"],
    ["8 small tortillas", "world", "Chickpea tacos"],
]

const weeklyProducts = [
    ["Milk", "dairy"],
    ["Eggs", "fridge"],
    ["Bread", "bread"],
    ["Apples", "fruit/vegetables"],
    ["Sparkling water", "drinks"],
    ["Coffee", "breakfast"],
]

// The days ago on which they were added: every week on this day, or every so many days.
const habits = [
    ["Milk", [7, 14, 21, 28, 35, 42]],
    ["Bananas", [7, 14, 21, 28, 35]],
    ["Bread", [7, 14, 21, 28]],
    ["Eggs", [9, 19, 29, 39]],
    ["Coffee", [16, 32, 48]],
    ["Pasta", [11, 22, 33, 44]],
]

const gateway = env.API_GATEWAY.replace(/\/$/, "")

async function send(url, method, body, headers) {
    const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json", ...headers },
        body: body === undefined ? undefined : JSON.stringify(body),
    })
    if (!response.ok) throw new Error(`${method} ${new URL(url).pathname}: ${response.status} ${await response.text()}`)
    return response.json()
}

const call = async (path, method = "GET", body) =>
    (await send(gateway + path, method, body, { Authorization: env.API_KEY })).data

/** The list is in the Firebase database for development, which has nothing to do with the real one. */
const setList = (products) => send(`${env.DATABASE_URL_DEV.replace(/\/$/, "")}/products.json`, "PUT", products)

async function fillList() {
    const saved = (await call(`/recipes/users/${USER}`)) ?? []
    const now = Date.now()

    const products = listProducts.map(([name, category, title], index) => {
        const recipe = saved.find((candidate) => candidate.title === title)
        return {
            id: randomUUID(),
            name,
            type: "text",
            user: USER,
            date: now - index * 60_000,
            category,
            ...(recipe && { recipe: { id: recipe.id, title } }),
        }
    })
    products.push({
        id: randomUUID(),
        name: "",
        type: "image",
        url: photo("1488477181946-6428a0291777"),
        user: USER,
        date: now - products.length * 60_000,
        category: "remaining",
    })
    await setList(Object.fromEntries(products.map((product) => [product.id, product])))
}

async function fillServices() {
    // Only a new database is empty, so your own recipes can't get mixed up with these.
    if ((await call(`/recipes/users/${USER}`))?.length || (await call("/products/weekly"))?.length) {
        throw new Error("There are recipes or weekly products already. Start the services with an empty DB, see above.")
    }

    for (const { ingredients, ...recipe } of recipes) {
        await call("/recipes", "POST", {
            ...recipe,
            user: USER,
            public: true,
            ingredients: ingredients.map((product) => ({ type: "text", product })),
        })
    }
    for (const [product, category] of weeklyProducts) {
        await call("/products/weekly", "POST", { product, category, user: USER })
    }
    for (const [product, daysAgo] of habits) {
        for (const days of [...daysAgo].reverse()) {
            const date = new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10)
            await call("/products/suggestions", "POST", { user: USER, product, date })
        }
    }
}

const LOG_USERS = [USER, "Emma"]
const REQUESTS_PER_SESSION = 9

/** Every request is logged by the gateway, and by the service that did the work. */
async function fillLogs() {
    await send(LOGS_URL, "DELETE")

    let time = Date.now()
    const logs = []
    for (const [index, request] of requests.entries()) {
        const { minutesAgo, method, path, service, duration, status = 200, sent, received } = request
        const session = Math.floor(index / REQUESTS_PER_SESSION)
        time -= minutesAgo * 60_000
        const traceId = randomUUID()
        const gatewaySpan = randomUUID()
        const steps = [
            { service: "API Gateway", spanId: gatewaySpan, durationMs: duration },
            {
                service: `${service} µS`,
                spanId: randomUUID(),
                parentSpanId: gatewaySpan,
                durationMs: Math.ceil(duration * 0.8),
            },
        ]
        for (const step of steps) {
            const log = {
                ...step,
                traceId,
                // Like in the real logs, only the gateway knows them.
                ...(step.parentSpanId
                    ? {}
                    : { user: LOG_USERS[session % LOG_USERS.length], sessionId: `demo-${session}` }),
                httpMethod: method,
                dateTime: new Date(time).toISOString(),
                error: status >= 400,
            }
            logs.push(
                { ...log, text: "incoming request", phase: "REQUEST", path, requestBody: sent && JSON.stringify(sent) },
                {
                    ...log,
                    text: status >= 400 ? "request failed" : "request completed",
                    phase: "RESPONSE",
                    path: path.split("?")[0],
                    statusCode: status,
                    responseBody: JSON.stringify(received),
                }
            )
        }
    }
    // The file has the oldest one first.
    for (const log of logs.reverse()) await send(LOGS_URL, "POST", log)
}

async function main() {
    if (!LOCAL_ADDRESS.test(new URL(gateway).hostname))
        throw new Error("API_GATEWAY isn't a local address, so nothing was changed.")

    const part = process.argv[2]
    if (part === "empty") return setList({})
    if (part === "logs") return fillLogs()
    if (!part) await fillServices()
    await fillList()
    if (!part) await fillLogs()
}

main().then(
    () => console.log("Done"),
    (error) => {
        console.error(error.message)
        process.exit(1)
    }
)
