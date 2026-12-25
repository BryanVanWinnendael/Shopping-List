import { useCallback, useContext } from "react"
import { useStore } from "zustand"
import { useShallow } from "zustand/react/shallow"
import { findCustomTheme } from "@/theme/customTheme"
import { ThemeSourceContext } from "@/theme/screenTheme"
import { buildVars } from "@/theme/themeVars"
import { User } from "@/types"

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

export default function useThemes() {
    // Select only what the theme needs: without a selector every component using
    // this hook (~100 of them) re-rendered on any settings store change.
    const { theme, customTheme, aColor, userColors, fontSize, user } = useStore(
        useContext(ThemeSourceContext),
        useShallow((state) => ({
            theme: state.theme,
            customTheme: findCustomTheme(state.customThemes, state.theme),
            aColor: state.aColor,
            userColors: state.userColors,
            fontSize: state.fontSize,
            user: state.user,
        }))
    )

    const vars = buildVars(theme, customTheme, aColor, fontSize)
    const { isLight, secondaryTextColor } = vars
    const appearance: "light" | "dark" = isLight ? "light" : "dark"

    /** The color a user has picked for their name, or the quiet text color. */
    const getLabelColor = useCallback(
        (givenUser: User | null = user) => {
            if (!userColors.enabled || !user || !givenUser) return secondaryTextColor
            return userColors.colors[capitalize(givenUser)] ?? secondaryTextColor
        },
        [secondaryTextColor, user, userColors]
    )

    return {
        vars,
        isLight,
        /** The same for what the system draws, like the keyboard and the status bar. */
        appearance,
        theme,
        /** Set while one of the user's own themes is on. */
        customTheme,
        getLabelColor,
    }
}
