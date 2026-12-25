import { StyleProp, ViewStyle } from "react-native"
import { EmptyState } from "@/components/ui"
import { AppErrorCode, explainError } from "@/lib/errors"
import { TintKey } from "@/theme/palettes"

type Props = {
    /** What failed, like "Couldn't load the recipes". */
    title: string
    error: AppErrorCode
    onRetry: () => void
    tint?: TintKey
    style?: StyleProp<ViewStyle>
}

/** In place of what a screen couldn't load: why, and a button to try again. See useLoadError. */
export default function LoadError({ title, error, onRetry, tint, style }: Props) {
    return (
        <EmptyState
            mood="sad"
            title={title}
            body={explainError(error)}
            // Asking again doesn't bring back what is gone.
            action={error === "not_found" ? undefined : "Try again"}
            onAction={onRetry}
            tint={tint}
            style={style}
        />
    )
}
