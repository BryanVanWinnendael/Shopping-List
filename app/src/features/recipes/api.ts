import { FilterStates } from "@/features/recipes/types"
import { request } from "@/lib/http"
import { User } from "@/types"
import {
    CreateRecipeRequest,
    CreateRecipeResponse,
    DeleteRecipeResponse,
    GetDistinctCountriesResponse,
    GetRecipeResponse,
    GetRecipesByUserResponse,
    GetRecipesResponse,
    SearchRecipesResponse,
    UpdateRecipeRequest,
    UpdateRecipeResponse,
} from "@/types/generated/contracts/recipes"

const RECIPES_PATH = "/recipes"

/** Filters that are off are left out. */
const toListParams = (user: User, page: number, filters: FilterStates) => {
    const params: Record<string, unknown> = { user, page, public: filters.public }

    const country = filters.country?.trim()
    if (country && country !== "Any") params.country = country
    if (filters.mealType !== "Any") params.mealType = filters.mealType
    if (filters.time) params.time = filters.time
    if (filters.isSaved !== undefined) params.isSaved = filters.isSaved

    return params
}

export const recipesClient = {
    getRecipes: (user: User, page: number, filters: FilterStates) =>
        request<GetRecipesResponse>(
            { url: RECIPES_PATH, params: toListParams(user, page, filters) },
            "Failed to get recipes"
        ),

    searchRecipes: (user: User, page: number, query: string, filters: FilterStates) => {
        const search = query.trim()
        const params = { ...toListParams(user, page, filters), ...(search ? { query: search } : {}) }

        return request<SearchRecipesResponse>({ url: `${RECIPES_PATH}/search`, params }, "Failed to get recipes")
    },

    getUserRecipes: (user: User) =>
        request<GetRecipesByUserResponse>({ url: `${RECIPES_PATH}/users/${user}` }, "Failed to get recipes"),

    /** The countries that recipes have. */
    getRecipesCountries: () =>
        request<GetDistinctCountriesResponse>({ url: `${RECIPES_PATH}/countries` }, "Failed to get recipes countries"),

    getRecipe: (id: string) => request<GetRecipeResponse>({ url: `${RECIPES_PATH}/${id}` }, "Failed to get recipe"),

    createRecipe: (body: CreateRecipeRequest) =>
        request<CreateRecipeResponse>({ url: RECIPES_PATH, method: "POST", body }, "Failed to create recipe"),

    updateRecipe: (id: string, body: UpdateRecipeRequest) =>
        request<UpdateRecipeResponse>({ url: `${RECIPES_PATH}/${id}`, method: "PUT", body }, "Failed to update recipe"),

    deleteRecipe: (id: string) =>
        request<DeleteRecipeResponse>({ url: `${RECIPES_PATH}/${id}`, method: "DELETE" }, "Failed to delete recipe"),
}
