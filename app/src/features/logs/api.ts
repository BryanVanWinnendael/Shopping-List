import uuid from "react-native-uuid"
import { ErrorHandler, request } from "@/lib/http"
import { getSession } from "@/lib/session"
import {
    CreateLogRequest,
    CreateLogResponse,
    DeleteLogResponse,
    GetLogsResponse,
} from "@/types/generated/contracts/logs"
import { Action } from "@/types/generated/models/action"

const LOGS_PATH = "logs"

export const logsClient = {
    /** Logs what the app itself did in Firebase, which no service sees. When it fails, that is nothing for the user. */
    createLog: (responseBody: string, action: Action, error = false) => {
        const { id: sessionId, user } = getSession()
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
            user,
            sessionId,
        }

        return request<CreateLogResponse>({ url: LOGS_PATH, method: "POST", body })
    },

    getLogs: (page: number, onError: ErrorHandler) =>
        request<GetLogsResponse>({ url: LOGS_PATH, params: { page } }, onError),

    deleteLogs: () => request<DeleteLogResponse>({ url: LOGS_PATH, method: "DELETE" }, "Couldn't delete the logs"),
}
