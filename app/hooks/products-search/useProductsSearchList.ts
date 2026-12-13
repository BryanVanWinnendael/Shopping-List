import { useCallback, useEffect, useRef } from "react"
import { FlatList } from "react-native"
import { useProductsSearchStore } from "@/stores/useProductsSearchStore"
import { productsSearchClient } from "@/lib/product-search"
import { Category } from "@/types/generated/models/category"
import { BottomSheetRef } from "@/components/native/bottom-sheet/appBottomSheet"

export function useProductsSearchList() {
    // Selectors, not the whole store: `query` changes on every product press, and
    // subscribing to it re-rendered the entire home screen each time.
    const response = useProductsSearchStore((state) => state.products)
    const setProducts = useProductsSearchStore((state) => state.setProducts)
    const setQuery = useProductsSearchStore((state) => state.setQuery)

    const bottomSheetRef = useRef<BottomSheetRef>(null)
    const flatListRef = useRef<FlatList>(null)
    const isFetching = useRef(false)

    const { page, totalPages, product, category, products } = response

    const open = useCallback(() => {
        setQuery(null)
        bottomSheetRef.current?.expand()
    }, [])

    const close = useCallback(() => {
        bottomSheetRef.current?.close()
    }, [])

    const getNextPage = useCallback(async () => {
        const nextPage = page + 1

        if (nextPage > totalPages) return
        if (isFetching.current) return

        isFetching.current = true

        try {
            const res = await productsSearchClient.fuzzySearchProducts(product, category, nextPage)
            if (res) {
                setProducts({
                    ...res,
                    products: [...products, ...res.products],
                })
            }
        } finally {
            // A failed request must not block paging forever.
            isFetching.current = false
        }
    }, [response])

    const searchProduct = useCallback(
        async (product: string, category: Category) => {
            const res = await productsSearchClient.fuzzySearchProducts(product, category, 0)
            if (!res) return
            setProducts(res)
        },
        [setProducts]
    )

    useEffect(() => {
        flatListRef.current?.scrollToOffset({ offset: 0, animated: true })
    }, [product, category])

    return {
        states: {
            bottomSheetRef,
            response,
            products: response.products,
            total: response.total,
            dateUpdated: response.dateUpdated,
        },
        actions: {
            close,
            open,
            getNextPage,
            setQuery,
            searchProduct,
        },
        refs: {
            flatListRef,
        },
    }
}
