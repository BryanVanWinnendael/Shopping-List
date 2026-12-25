// A small website with recipes, that the recipes service reads instead of the real one.
// Its HTML has only the parts that services/recipes/internal/online/site.go looks for.

const { createServer } = require("http")
const recipes = require("./onlineRecipes")

const PORT = 3010
const linkTo = (index) => `http://localhost:${PORT}/recipe/${index}`

function find(params) {
    if (Number(params.get("page") ?? 1) > 1) return []

    const query = (params.get("q") ?? "").toLowerCase()
    const tags = [...params].filter(([name]) => name.endsWith("[]")).map(([, value]) => value)
    return recipes.filter(
        ({ title, ingredients, tags: own }) =>
            [title, ...ingredients].join(" ").toLowerCase().includes(query) && tags.every((tag) => own.includes(tag))
    )
}

function listPage(found) {
    if (!found.length) return `<div class="noresult"></div>`

    const cards = found.map(
        (recipe) => `<div>
            <div class="image"><img src="${recipe.image}"></div>
            <div class="info clearfix"><h2><a href="${linkTo(recipes.indexOf(recipe))}">${recipe.title}</a></h2></div>
        </div>`
    )
    return `<p class="search-total">${found.length} recipes</p>${cards.join("")}`
}

function recipePage({ title, image, time, persons, ingredients, instructions, nutrition }) {
    const items = (name, values) => values.map((value) => `<li itemprop="${name}">${value}</li>`).join("")
    const facts = Object.entries(nutrition).map(([name, value]) => `<span itemprop="${name}">${value}</span>`)

    return `<h1 itemprop="name">${title}</h1>
        <img class="recipe-image" src="${image}">
        <div class="duration-container"><span class="duration">${time} min</span></div>
        <div class="yield-container"><span class="yield">${persons} persons</span></div>
        <ul>${items("recipeIngredient", ingredients)}</ul>
        <ol>${items("recipeInstructions", instructions)}</ol>
        ${facts.join("")}`
}

createServer((request, response) => {
    const { pathname, searchParams } = new URL(request.url, `http://localhost:${PORT}`)
    const recipe = recipes[pathname.match(/^\/recipe\/(\d+)$/)?.[1]]

    response.setHeader("Content-Type", "text/html; charset=utf-8")
    response.end(recipe ? recipePage(recipe) : listPage(find(searchParams)))
}).listen(PORT, "127.0.0.1", () => console.log(`The example website runs on port ${PORT}`))
