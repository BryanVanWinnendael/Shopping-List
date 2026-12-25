import { SunMoon } from "lucide-react-native"
import { RowPill, SettingsRow } from "@/features/settings/components/row"
import useThemes from "@/theme/useThemes"
import { openThemesSheet } from "@/features/themes/openThemesSheet"
import { THEMES } from "@/theme/palettes"

export default function ThemeSetting() {
    const { theme, customTheme } = useThemes()
    const name = customTheme?.name ?? THEMES.find((item) => item.key === theme)?.label

    return (
        <SettingsRow
            Icon={SunMoon}
            tint="lilac"
            title="Theme"
            subtitle={name ? `${name} is on` : "Pick one or make your own"}
            right={<RowPill label="Change" onPress={openThemesSheet} accessibilityLabel="Change theme" />}
        />
    )
}
