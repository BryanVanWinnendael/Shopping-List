// Newest first. minutesAgo is the time between a request and the one after it.
const ok = { data: { message: "done" } }
const recipe = "/api/recipes/7ece0cdd-5f3a-4c1e-9d0b-2f6a1c8e4b77"

const recent = [
    [
        "GET",
        "/api/products/search?query=apple&page=1",
        "Products",
        74,
        { data: { products: [{ name: "Apple Pink Lady PET 1L", brand: "Tropicana", category: "drinks" }] } },
    ],
    [
        "GET",
        "/api/products/categories/predict?product=Milk",
        "Products",
        6,
        { data: { product: "Milk", category: "dairy" } },
    ],
    ["GET", "/api/recipes?page=1&mealType=Dinner", "Recipes", 21, { data: { total: 6, page: 1, hasNext: false } }],
    ["GET", recipe, "Recipes", 9, { data: { title: "Chickpea tacos", time: 25, persons: 4 } }],
    ["POST", "/api/notifications/push/added/Bryan", "Notifications", 182, ok, { message: "Bryan added Milk" }],
    ["GET", "/api/recipes/online?page=0", "Recipes", 1640, { data: { page: 0, totalRecipes: 6218 } }],
    [
        "POST",
        "/api/storage/recipes/images/7ece0cdd-5f3a-4c1e-9d0b-2f6a1c8e4b77",
        "Storage",
        412,
        { data: { message: "image saved" } },
    ],
    [
        "GET",
        "/api/products/weekly/users/Bryan",
        "Products",
        12,
        {
            data: [
                { product: "Milk", category: "dairy" },
                { product: "Eggs", category: "fridge" },
            ],
        },
    ],
    [
        "GET",
        `/api/products/suggestions/users/Bryan?date=${new Date().toISOString().slice(0, 10)}`,
        "Products",
        8,
        { data: [{ product: "Bananas", reason: "weekday" }] },
    ],
    [
        "PUT",
        recipe,
        "Recipes",
        18,
        { data: { title: "Chickpea tacos" } },
        { title: "Chickpea tacos", user: "Bryan", time: 25 },
    ],
    ["GET", "/api/recipes/countries", "Recipes", 4, { data: ["🇲🇽 Mexico", "🇮🇹 Italy", "🇯🇵 Japan"] }],
    ["POST", "/api/products/categories/train", "Products", 2310, { data: { model: "naive bayes", accuracy: 0.94 } }],
    [
        "GET",
        "/api/notifications/users/Bryan",
        "Notifications",
        5,
        { data: { added: true, removed: true, weekly: true } },
    ],
]

const problem = {
    method: "GET",
    path: "/api/recipes/online/search?query=pasta&page=1",
    service: "Recipes",
    duration: 3020,
    status: 502,
    received: { error: "The recipe website can't be reached", code: "website_unavailable" },
}

const toRequest = ([method, path, service, duration, received, sent], index) => ({
    method,
    path,
    service,
    // Not every round takes exactly as long.
    duration: Math.round(duration * (0.8 + ((index * 7) % 10) / 20)),
    received,
    sent,
})

const requests = [...recent, ...recent, ...recent].map(toRequest)
requests.splice(4, 0, problem)

module.exports = requests.map((request, index) => ({ ...request, minutesAgo: index === 0 ? 1 : 2 + ((index * 5) % 9) }))
