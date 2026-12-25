import { ErrorHandler, request } from "@/lib/http"
import { ProductsSearchResponse } from "@/types/generated/contracts/products-search"
import { Category } from "@/types/generated/models/category"

export const productsSearchClient = {
    searchProducts: (query: string, page: number, categories: Category[] = [], onError?: ErrorHandler) =>
        request<ProductsSearchResponse>(
            {
                url: "products/search",
                params: { query, page, ...(categories.length ? { category: categories } : {}) },
            },
            onError ?? "Couldn't search products"
        ),
}
