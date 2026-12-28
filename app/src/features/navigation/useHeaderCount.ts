import { useEffect } from "react"
import { useHeaderStore } from "@/features/navigation/useHeaderStore"

type Route = Parameters<ReturnType<typeof useHeaderStore.getState>["setHeaderText"]>[0]

/** Shows "12 Recipes" as the title of the screen. Until a new count is known, the old one stays. */
export function useHeaderCount(route: Route, count: number | null, noun: string) {
    const setHeaderText = useHeaderStore((state) => state.setHeaderText)

    useEffect(() => {
        if (count !== null) setHeaderText(route, `${count} ${noun}${count === 1 ? "" : "s"}`)
    }, [route, count, noun, setHeaderText])
}
