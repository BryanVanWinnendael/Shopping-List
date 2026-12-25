import { ErrorHandler, request } from "@/lib/http"
import { User } from "@/types"
import {
    CreateWeeklyProductRequest,
    CreateWeeklyProductResponse,
    DeleteWeeklyProductResponse,
    GetAllWeeklyProductsResponse,
    GetWeeklyProductsByUserResponse,
    UpdateWeeklyProductCategoryRequest,
    UpdateWeeklyProductCategoryResponse,
} from "@/types/generated/contracts/weekly-products"

const WEEKLY_PATH = "products/weekly"

export const weeklyClient = {
    getWeeklyProductsByUser: (user: User, onError?: ErrorHandler) =>
        request<GetWeeklyProductsByUserResponse>(
            { url: `${WEEKLY_PATH}/users/${user}` },
            onError ?? "Couldn't load the weekly list"
        ),

    getWeeklyProducts: (onError: ErrorHandler) => request<GetAllWeeklyProductsResponse>({ url: WEEKLY_PATH }, onError),

    createWeeklyProduct: (body: CreateWeeklyProductRequest) =>
        request<CreateWeeklyProductResponse>(
            { url: WEEKLY_PATH, method: "POST", body },
            "Couldn't add it to the weekly list"
        ),

    deleteWeeklyProduct: (id: string) =>
        request<DeleteWeeklyProductResponse>(
            { url: `${WEEKLY_PATH}/${id}`, method: "DELETE" },
            "Couldn't remove it from the weekly list"
        ),

    updateWeeklyProductCategory: (id: string, body: UpdateWeeklyProductCategoryRequest) =>
        request<UpdateWeeklyProductCategoryResponse>(
            { url: `${WEEKLY_PATH}/${id}/category`, method: "PUT", body },
            "Couldn't change the category"
        ),
}
