import { request } from "@/lib/http"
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
    getWeeklyProductsByUser: (user: User) =>
        request<GetWeeklyProductsByUserResponse>(
            { url: `${WEEKLY_PATH}/users/${user}` },
            "Failed to get weekly products"
        ),

    getWeeklyProducts: () =>
        request<GetAllWeeklyProductsResponse>({ url: WEEKLY_PATH }, "Failed to get all weekly products"),

    createWeeklyProduct: (body: CreateWeeklyProductRequest) =>
        request<CreateWeeklyProductResponse>(
            { url: WEEKLY_PATH, method: "POST", body },
            "Failed to create weekly product"
        ),

    deleteWeeklyProduct: (id: string) =>
        request<DeleteWeeklyProductResponse>(
            { url: `${WEEKLY_PATH}/${id}`, method: "DELETE" },
            "Failed to delete weekly product"
        ),

    updateWeeklyProductCategory: (id: string, body: UpdateWeeklyProductCategoryRequest) =>
        request<UpdateWeeklyProductCategoryResponse>(
            { url: `${WEEKLY_PATH}/${id}/category`, method: "PUT", body },
            "Failed to update weekly product"
        ),
}
