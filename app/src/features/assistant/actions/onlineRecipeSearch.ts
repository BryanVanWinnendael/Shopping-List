import { onlineRecipesClient } from "@/features/online-recipes/api"

const EMPTY_FILTER = { kitchens: [], courses: [], dishes: [], specials: [] }

/** Pages fetched per search (in parallel), so a good match on page 3 isn't missed. */
const SEARCH_PAGES = 3

const SEARCH_RESULTS = 8

/** Lowercase, no accents, letters and digits only: "Tomaten-soep" -> "tomaten soep". */
const normalize = (value: string) =>
    value
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, " ")
        .trim()

/**
 * How well a title matches the search words. Spaces are ignored for the
 * phrase, so "tomaten soep" also finds "tomatensoep".
 */
function matchScore(title: string, query: string) {
    const words = normalize(query).split(" ").filter(Boolean)
    if (!words.length) return 0
    const text = normalize(title)
    const joined = text.replace(/ /g, "")
    if (joined.includes(words.join(""))) return 100
    const found = words.filter((word) => joined.includes(word)).length
    return found === words.length ? 50 : (found / words.length) * 40
}

/** Words that only make the site's search worse: "tomatensoep recept" finds less than "tomatensoep". */
const FILLER = new Set([
    "recept",
    "recepten",
    "recipe",
    "recipes",
    "idee",
    "ideeen",
    "idea",
    "ideas",
    "gerecht",
    "gerechten",
    "lekker",
    "lekkere",
    "een",
    "a",
    "some",
])

/**
 * A few pages of results, best title matches first; ties keep the site's order.
 * Dutch writes dishes as one word, and the site only matches whole words: "tomaten
 * soep" mostly finds other soups, "tomatensoep" finds tomato soups. So a short
 * multi-word search also runs joined, and its results count first.
 */
export async function searchRanked(query: string) {
    const words = normalize(query)
        .split(" ")
        .filter((word) => word && !FILLER.has(word))
    const cleaned = words.join(" ") || query
    const joined = words.length >= 2 && words.length <= 3 ? words.join("") : null

    const requests = [
        ...(joined ? [onlineRecipesClient.searchOnlineRecipes(joined, EMPTY_FILTER, 1)] : []),
        ...Array.from({ length: SEARCH_PAGES }, (_, index) =>
            // Only the main search's first page reports a failure to the user.
            onlineRecipesClient.searchOnlineRecipes(
                cleaned,
                EMPTY_FILTER,
                index + 1,
                index === 0 ? "Couldn't search online recipes" : undefined
            )
        ),
    ]
    const pages = await Promise.all(requests)
    if (pages.every((page) => !page)) return null

    const seen = new Set<string>()
    const results = pages
        .flatMap((page) => page?.recipes ?? [])
        .filter((recipe) => recipe.url && !seen.has(recipe.url) && seen.add(recipe.url))

    const recipes = results
        .map((recipe, order) => ({ recipe, order, score: matchScore(recipe.title, cleaned) }))
        .sort((a, b) => b.score - a.score || a.order - b.order)
        .slice(0, SEARCH_RESULTS)
        .map(({ recipe }) => recipe)

    // The joined form also finds the most on the online recipes page.
    return { recipes, siteQuery: joined ?? cleaned }
}
