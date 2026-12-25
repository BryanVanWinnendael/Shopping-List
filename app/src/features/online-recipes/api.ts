import { ErrorHandler, request } from "@/lib/http"
import {
    GetOnlineRecipeDetailsResponse,
    GetOnlineRecipesResponse,
    SearchOnlineRecipesResponse,
} from "@/types/generated/contracts/recipes"
import { OnlineRecipeFilter } from "@/types/generated/models/online_recipe_filter"

const ONLINE_RECIPES_PATH = "/recipes/online"

// Empty groups are left out so the backend can tell "not filtered" from "filtered
// with nothing selected".
const toFilterParams = (filter: OnlineRecipeFilter): Record<string, string[]> => ({
    ...(filter.kitchens.length ? { kitchen: filter.kitchens } : {}),
    ...(filter.courses.length ? { course: filter.courses } : {}),
    ...(filter.dishes.length ? { dish: filter.dishes } : {}),
    ...(filter.specials.length ? { special: filter.specials } : {}),
})

export const onlineRecipesClient = {
    getOnlineRecipes: (filter: OnlineRecipeFilter, page: number, onError: ErrorHandler) =>
        request<GetOnlineRecipesResponse>(
            { url: ONLINE_RECIPES_PATH, params: { page, ...toFilterParams(filter) } },
            onError
        ),

    getOnlineRecipeDetails: (url: string, onError?: ErrorHandler) =>
        request<GetOnlineRecipeDetailsResponse>(
            { url: `${ONLINE_RECIPES_PATH}/details`, params: { url } },
            onError ?? "Couldn't load the recipe"
        ),

    searchOnlineRecipes: (
        query: string,
        filter: OnlineRecipeFilter,
        page: number,
        /** Left out, the user isn't told, e.g. for the assistant's extra pages, which may not exist. */
        onError?: string | ErrorHandler
    ) =>
        request<SearchOnlineRecipesResponse>(
            { url: `${ONLINE_RECIPES_PATH}/search`, params: { query, page, ...toFilterParams(filter) } },
            onError
        ),
}
