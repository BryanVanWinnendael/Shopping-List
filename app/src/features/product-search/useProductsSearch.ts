import { useCallback, useEffect, useRef, useState } from "react"
import { productsSearchClient } from "@/features/product-search/api"
import { Category } from "@/types/generated/models/category"
import { ProductsSearchResponse } from "@/types/generated/contracts/products-search"
import { useHeaderStore } from "@/features/navigation/useHeaderStore"
import { useLoadError } from "@/hooks/useLoadError"
import { DEBOUNCE_TIME } from "@/lib/constants"

const EMPTY_RESULT: ProductsSearchResponse = {
    products: [],
    dateUpdated: "",
    page: 0,
    pageSize: 0,
    total: 0,
    totalPages: 0,
    category: "remaining",
    product: "",
}

export function useProductsSearch() {
    const setHeaderText = useHeaderStore((state) => state.setHeaderText)
    const debounceTimeout = useRef<ReturnType<typeof setTimeout> | null>(null)
    const isFetching = useRef(false)

    const [query, setQuery] = useState("")
    const [results, setResults] = useState<ProductsSearchResponse>(EMPTY_RESULT)
    // The first load starts right after the first render.
    const [loading, setLoading] = useState(true)
    const [refreshing, setRefreshing] = useState(false)
    const [selectedCategories, setSelectedCategories] = useState<Category[]>([])
    const { error, onError, clearError } = useLoadError("Couldn't load the products", !results.products.length)

    const getProducts = useCallback(async (query: string, categories: Category[], page = 1, replace = false) => {
        if (isFetching.current) return
        isFetching.current = true

        if (replace) setLoading(true)

        const response = await productsSearchClient.searchProducts(query, page, categories, onError)
        if (response) {
            clearError()
            setHeaderText("searchProducts", `${response.total} Products`)
            setResults((prev) =>
                replace
                    ? response
                    : {
                          ...prev,
                          ...response,
                          products: [...prev.products, ...response.products],
                      }
            )
        }

        setLoading(false)
        isFetching.current = false
    }, [])

    const updateQuery = (text: string) => {
        setQuery(text)

        if (debounceTimeout.current) {
            clearTimeout(debounceTimeout.current)
        }

        debounceTimeout.current = setTimeout(async () => {
            await getProducts(text, selectedCategories, 1, true)
        }, DEBOUNCE_TIME)
    }

    const applyFilters = async (categories: Category[]) => {
        setSelectedCategories(categories)
        await getProducts(query, categories, 1, true)
    }

    const getNextPage = async () => {
        if (results.page >= results.totalPages) return
        await getProducts(query, selectedCategories, results.page + 1, false)
    }

    const refresh = useCallback(async () => {
        setRefreshing(true)

        try {
            await getProducts(query, selectedCategories, 1, true)
        } finally {
            setRefreshing(false)
        }
    }, [query, selectedCategories, getProducts])

    useEffect(() => {
        getProducts("", [], 1, true)
    }, [getProducts])

    return {
        states: {
            query,
            results,
            loading,
            error,
            refreshing,
            selectedCategories,
        },
        actions: {
            updateQuery,
            applyFilters,
            getNextPage,
            refresh,
        },
    }
}
