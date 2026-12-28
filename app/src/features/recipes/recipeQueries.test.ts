import {
    addRecipe,
    changeRecipe,
    getListedRecipes,
    recipeListKey,
    removeRecipe,
} from "@/features/recipes/recipeQueries"
import { FilterStates } from "@/features/recipes/types"
import { useRecipesStore } from "@/features/recipes/useRecipesStore"
import { queryClient } from "@/lib/query"
import { Recipe } from "@/types/generated/models/recipe"

jest.mock("@/lib/toast", () => ({ showError: jest.fn(), showProblem: jest.fn() }))

const recipe = (id: string, title: string) => ({ id, title }) as Recipe
const key = recipeListKey("Anna", {} as FilterStates, "")
const list = () => queryClient.getQueryData<{ pages: { total: number }[] }>(key)
const titles = () => getListedRecipes("all").map(({ title }) => title)

beforeEach(() => {
    useRecipesStore.setState({ favoriteRecipes: [] })
    queryClient.setQueryData(key, {
        pages: [
            { total: 3, recipes: [recipe("1", "Bread"), recipe("2", "Pasta")] },
            { total: 3, recipes: [recipe("3", "Soup")] },
        ],
        pageParams: [1, 2],
    })
})

afterEach(() => queryClient.clear())

it("puts a new recipe in its place", () => {
    addRecipe(recipe("4", "Cake"))
    expect(titles()).toEqual(["Bread", "Cake", "Pasta", "Soup"])
    expect(list()?.pages[0].total).toBe(4)
})

it("changes a recipe in the list and in the favorites", () => {
    useRecipesStore.setState({ favoriteRecipes: [recipe("2", "Pasta")] })
    changeRecipe(recipe("2", "Aubergine"))
    expect(titles()).toEqual(["Aubergine", "Bread", "Soup"])
    expect(useRecipesStore.getState().favoriteRecipes[0].title).toBe("Aubergine")
})

it("removes a recipe, and leaves the count alone when it isn't listed", () => {
    removeRecipe("3")
    expect(titles()).toEqual(["Bread", "Pasta"])
    expect(list()?.pages.map(({ total }) => total)).toEqual([2, 2])

    removeRecipe("unknown")
    expect(list()?.pages.map(({ total }) => total)).toEqual([2, 2])
})
