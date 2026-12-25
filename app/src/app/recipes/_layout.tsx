import { Stack } from "expo-router"
import { recipePageOptions } from "@/components/photo-flight/usePhotoFlight"

export default function RecipesLayout() {
    return (
        <Stack
            screenOptions={{
                headerShown: false,
            }}
        >
            <Stack.Screen name="index" />

            <Stack.Screen
                name="[id]"
                options={({ route }) => recipePageOptions((route.params as { id?: string } | undefined)?.id)}
            />
        </Stack>
    )
}
