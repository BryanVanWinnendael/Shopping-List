import { LONG_TIMEOUT_MS, request } from "@/lib/http"
import {
    CreateCategoryRequest,
    CreateCategoryResponse,
    GetCategoryResponse,
    TrainModelResponse,
} from "@/types/generated/contracts/categories"

const CATEGORIES_PATH = "products/categories"

// A product is only sent after this, so it doesn't wait for long.
const PREDICT_TIMEOUT_MS = 3_000

export const categoryClient = {
    /** The category the model expects for a product. The user isn't told when it fails: "remaining" will do too. */
    getCategory: (product: string) =>
        request<GetCategoryResponse>({
            url: `${CATEGORIES_PATH}/predict`,
            params: { product },
            timeout: PREDICT_TIMEOUT_MS,
        }),

    /** Teaches the model the right category of a product. */
    createCategory: (body: CreateCategoryRequest) =>
        request<CreateCategoryResponse>({ url: CATEGORIES_PATH, method: "POST", body }, "Couldn't teach the category"),

    trainModel: () =>
        request<TrainModelResponse>(
            { url: `${CATEGORIES_PATH}/train`, method: "POST", timeout: LONG_TIMEOUT_MS },
            "Couldn't train the model"
        ),
}
