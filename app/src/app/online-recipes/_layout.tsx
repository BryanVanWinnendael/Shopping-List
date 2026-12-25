import { useEffect } from "react"
import { Stack } from "expo-router"
import { recipePageOptions } from "@/components/photo-flight/usePhotoFlight"
import { useViewLaterStore } from "@/features/online-recipes/useViewLaterStore"

export default function OnlineRecipesLayout() {
    const loadViewLater = useViewLaterStore((state) => state.loadViewLater)

    useEffect(() => {
        loadViewLater()
    }, [loadViewLater])

    return (
        <Stack
            screenOptions={{
                headerShown: false,
            }}
        >
            <Stack.Screen name="index" />
            <Stack.Screen
                name="details"
                options={({ route }) => recipePageOptions((route.params as { url?: string } | undefined)?.url)}
            />
        </Stack>
    )
}
