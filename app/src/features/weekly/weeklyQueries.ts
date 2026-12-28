import { queryOptions } from "@tanstack/react-query"
import { useSettingsStore } from "@/features/settings/useSettingsStore"
import { weeklyClient } from "@/features/weekly/api"
import { orThrow, queryClient } from "@/lib/query"
import { User } from "@/types"
import { WeeklyProduct } from "@/types/generated/models/weekly_product"

type Products = WeeklyProduct[]

const WEEKLY = ["weekly"]

/** The weekly products of one user. */
export const weeklyQuery = (user: User | null) =>
    queryOptions({
        queryKey: [...WEEKLY, "users", user],
        queryFn: ({ signal }) => orThrow(signal, (onError) => weeklyClient.getWeeklyProductsByUser(user!, onError)),
        enabled: !!user,
    })

/** Those of everyone. */
export const allWeeklyQuery = queryOptions({
    queryKey: [...WEEKLY, "all"],
    queryFn: ({ signal }) => orThrow(signal, weeklyClient.getWeeklyProducts),
})

/** Of whoever uses the app now: what is loaded so far. */
export const getWeeklyProducts = (): Products =>
    queryClient.getQueryData(weeklyQuery(useSettingsStore.getState().user).queryKey) ?? []

/** Loads them when that didn't happen yet. Throws when it fails. */
export async function loadWeeklyProducts() {
    const { user } = useSettingsStore.getState()
    if (user) await queryClient.ensureQueryData(weeklyQuery(user))
}

/** Shows a change right away, and then asks the server for the lists again. */
export function changeWeeklyProducts(user: User, change: (products: Products) => Products) {
    queryClient.setQueryData(weeklyQuery(user).queryKey, (products) => products && change(products))
    void queryClient.invalidateQueries({ queryKey: WEEKLY })
}

/** The same for a product that is in the list of its user and in that of everyone. */
export function replaceWeeklyProduct(updated: WeeklyProduct) {
    queryClient.setQueriesData<Products>({ queryKey: WEEKLY }, (products) =>
        products?.map((product) => (product.id === updated.id ? { ...product, ...updated } : product))
    )
}
