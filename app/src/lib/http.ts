import { API_GATEWAY, API_KEY } from "@env"
import axios, { AxiosRequestConfig } from "axios"
import qs from "qs"
import Toast from "react-native-toast-message"

type RequestOptions = {
    url: string
    /** GET when left out. */
    method?: "GET" | "POST" | "PUT" | "DELETE"
    /** Sent as JSON, or as a form when it is FormData. */
    body?: unknown
    /** Query parameters; a list is sent as the same parameter several times. */
    params?: Record<string, unknown>
}

/**
 * Asks the API gateway for something. Never throws: when it fails the answer
 * is null and the user sees `errorText`, or nothing when it is left out.
 */
export async function request<Response>(
    { url, method = "GET", body, params }: RequestOptions,
    errorText?: string
): Promise<Response | null> {
    const headers: Record<string, string> = { Authorization: API_KEY }
    if (!(body instanceof FormData)) headers["Content-Type"] = "application/json"

    const config: AxiosRequestConfig = {
        baseURL: API_GATEWAY,
        url,
        method,
        params,
        headers,
        data: body,
        paramsSerializer: (values) => qs.stringify(values, { arrayFormat: "repeat" }),
    }

    try {
        const response = await axios(config)
        return response.data.data as Response
    } catch (error: any) {
        console.error("HTTP Request failed:", error.message || error)
        console.error("Request config:", config)
        if (errorText) Toast.show({ type: "error", text1: `Error: ${errorText}` })
        return null
    }
}
