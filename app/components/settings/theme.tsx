import { SunMoon } from "lucide-react-native"
import { RowPill, SettingsRow } from "@/components/settings/row"
import useThemes from "@/hooks/themes/useThemes"
import { THEMES } from "@/lib/constants"
import { openThemesSheet } from "@/lib/themesSheet"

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
