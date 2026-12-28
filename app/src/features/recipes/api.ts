import { FilterStates } from "@/features/recipes/types"
import { ErrorHandler, request } from "@/lib/http"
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
    getRecipes: (user: User, page: number, filters: FilterStates, onError: ErrorHandler) =>
        request<GetRecipesResponse>({ url: RECIPES_PATH, params: toListParams(user, page, filters) }, onError),

    searchRecipes: (user: User, page: number, query: string, filters: FilterStates, onError?: ErrorHandler) => {
        const search = query.trim()
        const params = { ...toListParams(user, page, filters), ...(search ? { query: search } : {}) }

        return request<SearchRecipesResponse>(
            { url: `${RECIPES_PATH}/search`, params },
            onError ?? "Couldn't search your recipes"
        )
    },

    /** Quiet: the screens work without them. */
    getUserRecipes: (user: User, onError?: ErrorHandler) =>
        request<GetRecipesByUserResponse>({ url: `${RECIPES_PATH}/users/${user}` }, onError),

    /** The countries that recipes have. Quiet: the other filters work without them. */
    getRecipesCountries: (onError?: ErrorHandler) =>
        request<GetDistinctCountriesResponse>({ url: `${RECIPES_PATH}/countries` }, onError),

    getRecipe: (id: string, onError?: ErrorHandler) =>
        request<GetRecipeResponse>({ url: `${RECIPES_PATH}/${id}` }, onError ?? "Couldn't load the recipe"),

    createRecipe: (body: CreateRecipeRequest, onError?: ErrorHandler) =>
        request<CreateRecipeResponse>(
            { url: RECIPES_PATH, method: "POST", body },
            onError ?? "Couldn't save the recipe"
        ),

    updateRecipe: (id: string, body: UpdateRecipeRequest, onError?: ErrorHandler) =>
        request<UpdateRecipeResponse>(
            { url: `${RECIPES_PATH}/${id}`, method: "PUT", body },
            onError ?? "Couldn't save the recipe"
        ),

    deleteRecipe: (id: string) =>
        request<DeleteRecipeResponse>({ url: `${RECIPES_PATH}/${id}`, method: "DELETE" }, "Couldn't delete the recipe"),
}
