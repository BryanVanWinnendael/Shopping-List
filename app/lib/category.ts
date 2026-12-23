import { httpRequest } from "./httpHelper"
import Toast from "react-native-toast-message"
import {
    CreateCategoryRequest,
    CreateCategoryResponse,
    GetCategoryResponse,
} from "@/types/generated/contracts/categories"

const CATEGORIES_PATH = "products/categories"

const getCategory = async (product: string): Promise<GetCategoryResponse | null> => {
    try {
        const response = await httpRequest<GetCategoryResponse>({
            url: `${CATEGORIES_PATH}/predict`,
            method: "GET",
            params: { product },
        })

        return response.data
    } catch (error) {
        Toast.show({
            type: "error",
            text1: "Error: Failed to get category",
        })
        return null
    }
}

const createCategory = async (request: CreateCategoryRequest): Promise<CreateCategoryResponse | null> => {
    try {
        const response = await httpRequest<CreateCategoryResponse>({
            url: CATEGORIES_PATH,
            method: "POST",
            body: request,
        })

        return response.data
    } catch (error) {
        Toast.show({
            type: "error",
            text1: "Error: Failed to create category",
        })
        return null
    }
}

export const categoryClient = {
    getCategory,
    createCategory,
}
