import { request } from "@/lib/http"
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
    getOnlineRecipes: (filter: OnlineRecipeFilter, page: number) =>
        request<GetOnlineRecipesResponse>(
            { url: ONLINE_RECIPES_PATH, params: { page, ...toFilterParams(filter) } },
            "Failed to get online recipes"
        ),

    getOnlineRecipeDetails: (url: string) =>
        request<GetOnlineRecipeDetailsResponse>(
            { url: `${ONLINE_RECIPES_PATH}/details`, params: { url } },
            "Failed to get online recipe details"
        ),

    searchOnlineRecipes: (
        query: string,
        filter: OnlineRecipeFilter,
        page: number,
        /** No error toast, e.g. for the assistant's extra pages, which may not exist. */
        quiet = false
    ) =>
        request<SearchOnlineRecipesResponse>(
            { url: `${ONLINE_RECIPES_PATH}/search`, params: { query, page, ...toFilterParams(filter) } },
            quiet ? undefined : "Failed to search online recipes"
        ),
}
