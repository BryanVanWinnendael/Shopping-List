import { request } from "@/lib/http"
import {
    CreateCategoryRequest,
    CreateCategoryResponse,
    GetCategoryResponse,
    TrainModelResponse,
} from "@/types/generated/contracts/categories"

const CATEGORIES_PATH = "products/categories"

export const categoryClient = {
    /** The category the model expects for a product. */
    getCategory: (product: string) =>
        request<GetCategoryResponse>(
            { url: `${CATEGORIES_PATH}/predict`, params: { product } },
            "Failed to get category"
        ),

    /** Teaches the model the right category of a product. */
    createCategory: (body: CreateCategoryRequest) =>
        request<CreateCategoryResponse>({ url: CATEGORIES_PATH, method: "POST", body }, "Failed to create category"),

    trainModel: () =>
        request<TrainModelResponse>({ url: `${CATEGORIES_PATH}/train`, method: "POST" }, "Failed to train model"),
}
