import { httpRequest } from "./httpHelper"
import { User } from "@/types"
import Toast from "react-native-toast-message"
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

const getWeeklyProductsByUser = async (user: User): Promise<GetWeeklyProductsByUserResponse | null> => {
    try {
        const response = await httpRequest<GetWeeklyProductsByUserResponse>({
            url: `${WEEKLY_PATH}/users/${user}`,
            method: "GET",
        })

        return response.data
    } catch (error) {
        Toast.show({
            type: "error",
            text1: "Error: Failed to get weekly products",
        })
        return null
    }
}

const getWeeklyProducts = async (): Promise<GetAllWeeklyProductsResponse | null> => {
    try {
        const response = await httpRequest<GetAllWeeklyProductsResponse>({
            url: WEEKLY_PATH,
            method: "GET",
        })

        return response.data
    } catch (error) {
        Toast.show({
            type: "error",
            text1: "Error: Failed to get all weekly products",
        })
        return null
    }
}

const createWeeklyProduct = async (
    request: CreateWeeklyProductRequest
): Promise<CreateWeeklyProductResponse | null> => {
    try {
        const response = await httpRequest<CreateWeeklyProductResponse>({
            url: WEEKLY_PATH,
            method: "POST",
            body: request,
        })

        return response.data
    } catch (error) {
        Toast.show({
            type: "error",
            text1: "Error: Failed to create weekly product",
        })
        return null
    }
}

const deleteWeeklyProduct = async (id: string): Promise<DeleteWeeklyProductResponse | null> => {
    try {
        const response = await httpRequest<DeleteWeeklyProductResponse>({
            url: `${WEEKLY_PATH}/${id}`,
            method: "DELETE",
        })

        return response.data
    } catch (error) {
        Toast.show({
            type: "error",
            text1: "Error: Failed to delete weekly product",
        })
        return null
    }
}

const updateWeeklyProductCategory = async (
    id: string,
    request: UpdateWeeklyProductCategoryRequest
): Promise<UpdateWeeklyProductCategoryResponse | null> => {
    try {
        const response = await httpRequest<UpdateWeeklyProductCategoryResponse>({
            url: `${WEEKLY_PATH}/${id}/category`,
            method: "PUT",
            body: request,
        })

        return response.data
    } catch (error) {
        Toast.show({
            type: "error",
            text1: "Error: Failed to update weekly product",
        })
        return null
    }
}

export const weeklyClient = {
    getWeeklyProductsByUser,
    getWeeklyProducts,
    createWeeklyProduct,
    deleteWeeklyProduct,
    updateWeeklyProductCategory,
}
