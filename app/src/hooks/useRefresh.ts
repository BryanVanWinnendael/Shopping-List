import { useCallback, useState } from "react"

/**
 * For pulling down a list: `refreshing` is only true for that, not for other loading.
 *
 * @param reload Never throws.
 */
export function useRefresh(reload: () => Promise<unknown>) {
    const [refreshing, setRefreshing] = useState(false)

    const refresh = useCallback(async () => {
        setRefreshing(true)
        await reload()
        setRefreshing(false)
    }, [reload])

    return { refreshing, refresh }
}
