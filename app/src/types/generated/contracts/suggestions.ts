// THIS IS AN AUTO GENERATED FILE BY SHOPPING LIST CONTRACT GENERATOR. DO NOT EDIT.

import { Suggestion } from "../models/suggestion"

export interface RecordAddedProductRequest {
  user: string
  product: string
  date: string
}

export interface RecordAddedProductResponse {
  message: string
}

export type GetSuggestionsResponse = Suggestion[]

