// THIS IS AN AUTO GENERATED FILE BY SHOPPING LIST CONTRACT GENERATOR. DO NOT EDIT.

import { Category } from "../models/category"
import { WeeklyProduct } from "../models/weekly_product"

export interface CreateWeeklyProductRequest {
  category: Category
  user: string
  product: string
}

export type CreateWeeklyProductResponse = WeeklyProduct

export interface UpdateWeeklyProductCategoryRequest {
  category: Category
}

export type UpdateWeeklyProductCategoryResponse = WeeklyProduct

export type GetAllWeeklyProductsResponse = WeeklyProduct[]

export type GetWeeklyProductsByUserResponse = WeeklyProduct[]

export interface DeleteWeeklyProductResponse {
  id: string
  message?: string | null
}

