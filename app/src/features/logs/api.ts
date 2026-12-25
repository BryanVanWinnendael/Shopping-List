import uuid from "react-native-uuid"
import { request } from "@/lib/http"
import {
    CreateLogRequest,
    CreateLogResponse,
    DeleteLogResponse,
    GetLogsResponse,
} from "@/types/generated/contracts/logs"
import { Action } from "@/types/generated/models/action"

const LOGS_PATH = "logs"

export const logsClient = {
    /** Logs what the app itself did in Firebase, which no service sees. */
    createLog: (responseBody: string, action: Action, error = false) => {
        const body: CreateLogRequest = {
            dateTime: new Date().toISOString(),
            text: error ? "Firebase request failed" : "Firebase request completed",
            service: "App",
            path: "Firebase",
            traceId: uuid.v4(),
            httpMethod: action,
            responseBody,
            error,
            phase: "REQUEST",
        }

        return request<CreateLogResponse>({ url: LOGS_PATH, method: "POST", body }, "Failed to create log")
    },

    getLogs: (page: number) => request<GetLogsResponse>({ url: LOGS_PATH, params: { page } }, "Failed to get logs"),

    deleteLogs: () => request<DeleteLogResponse>({ url: LOGS_PATH, method: "DELETE" }, "Failed to delete logs"),
}
