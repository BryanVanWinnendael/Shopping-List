import { useMemo, useState } from "react"
import { useHeaderCount } from "@/features/navigation/useHeaderCount"
import { productsSearchClient } from "@/features/product-search/api"
import { useDebounced } from "@/hooks/useDebounced"
import { usePagedQuery } from "@/hooks/usePagedQuery"
import { DEBOUNCE_TIME } from "@/lib/constants"
import { Category } from "@/types/generated/models/category"

export function useProductsSearch() {
    const [query, setQuery] = useState("")
    const [categories, setCategories] = useState<Category[]>([])

    const typed = query.trim()
    const search = useDebounced(typed, DEBOUNCE_TIME)

    const { pages, ...list } = usePagedQuery({
        queryKey: ["products", search, categories],
        ask: (page, onError) => productsSearchClient.searchProducts(search, page, categories, onError),
        nextPage: ({ page, totalPages }) => (page < totalPages ? page + 1 : undefined),
        waiting: search !== typed,
        title: "Couldn't load the products",
    })

    const products = useMemo(() => pages.flatMap((page) => page.products), [pages])
    useHeaderCount("searchProducts", pages.length ? pages[pages.length - 1].total : null, "Product")

    return { ...list, products, query, setQuery, categories, setCategories }
}
