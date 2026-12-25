import { useCallback, useEffect, useRef, useState } from "react"
import { productsSearchClient } from "@/features/product-search/api"
import { Category } from "@/types/generated/models/category"
import { ProductsSearchResponse } from "@/types/generated/contracts/products-search"
import { useHeaderStore } from "@/features/navigation/useHeaderStore"
import { useLoadError } from "@/hooks/useLoadError"
import { DEBOUNCE_TIME } from "@/lib/constants"
import { ErrorHandler } from "@/lib/http"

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
    const loadingRef = useRef(false)
    const requestRef = useRef(0)

    const [query, setQuery] = useState("")
    const [results, setResults] = useState<ProductsSearchResponse>(EMPTY_RESULT)
    // The first load starts right after the first render.
    const [loading, setLoading] = useState(true)
    /** Other results are on their way, so what the list has now no longer fits. */
    const [replacing, setReplacing] = useState(true)
    const [refreshing, setRefreshing] = useState(false)
    const [selectedCategories, setSelectedCategories] = useState<Category[]>([])
    const { error, onError, clearError } = useLoadError("Couldn't load the products", !results.products.length)

    // Only the latest request counts, so an answer that arrives late can't replace a newer one.
    const getProducts = useCallback(async (query: string, categories: Category[], page = 1) => {
        const isFirst = page === 1
        if (!isFirst && loadingRef.current) return
        if (isFirst && debounceTimeout.current) clearTimeout(debounceTimeout.current)

        const request = ++requestRef.current
        const isLatest = () => request === requestRef.current

        loadingRef.current = true
        setLoading(true)

        const showIfLatest: ErrorHandler = (code) => isLatest() && onError(code)
        const response = await productsSearchClient.searchProducts(query, page, categories, showIfLatest)
        if (!isLatest()) return

        if (response) {
            clearError()
            setHeaderText("searchProducts", `${response.total} Products`)
            setResults((prev) =>
                isFirst ? response : { ...response, products: [...prev.products, ...response.products] }
            )
        }

        loadingRef.current = false
        setLoading(false)
        setReplacing(false)
    }, [])

    /** Without the old results a failed search shows its error, not products for another word. */
    const startReplacing = () => {
        setReplacing(true)
        setResults(EMPTY_RESULT)
    }

    const updateQuery = (text: string) => {
        setQuery(text)
        // Shows right away that something happens, and stops what was still loading.
        requestRef.current++
        loadingRef.current = true
        startReplacing()

        if (debounceTimeout.current) clearTimeout(debounceTimeout.current)
        debounceTimeout.current = setTimeout(() => void getProducts(text, selectedCategories), DEBOUNCE_TIME)
    }

    const applyFilters = async (categories: Category[]) => {
        setSelectedCategories(categories)
        startReplacing()
        await getProducts(query, categories)
    }

    const getNextPage = async () => {
        if (results.page >= results.totalPages) return
        await getProducts(query, selectedCategories, results.page + 1)
    }

    const refresh = useCallback(async () => {
        setRefreshing(true)

        try {
            await getProducts(query, selectedCategories)
        } finally {
            setRefreshing(false)
        }
    }, [query, selectedCategories, getProducts])

    useEffect(() => {
        void getProducts("", [])
        return () => {
            if (debounceTimeout.current) clearTimeout(debounceTimeout.current)
        }
    }, [getProducts])

    return {
        states: {
            query,
            results,
            loading,
            replacing,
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
