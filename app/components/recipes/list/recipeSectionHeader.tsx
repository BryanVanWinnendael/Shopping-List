import { StyleSheet, View } from "react-native"
import { ChefHat, Globe, LucideIcon, Star } from "lucide-react-native"
import { SectionTitle, TintBadge } from "@/components/ui"
import { TintKey } from "@/hooks/themes/useThemes"
import { SPACING } from "@/lib/theme"

type Props = {
    title: string
}

// Each section gets the tint of its job (see DESIGN.md): peach for my recipes,
// sky for recipes from others, butter for favourites.
const SECTION_STYLE: Record<string, { Icon: LucideIcon; tint: TintKey }> = {
    "Favorite Recipes": { Icon: Star, tint: "butter" },
    "My Recipes": { Icon: ChefHat, tint: "peach" },
    "Public Recipes": { Icon: Globe, tint: "sky" },
}

// Section titles come in title case from the list hook; the garden look is sentence case.
const sentenceCase = (text: string) => (text ? text.charAt(0).toUpperCase() + text.slice(1).toLowerCase() : text)

export default function RecipeSectionHeader({ title }: Props) {
    const section = SECTION_STYLE[title]

    return (
        <View style={styles.row}>
            {section ? <TintBadge Icon={section.Icon} tint={section.tint} size={30} /> : null}
            <SectionTitle style={styles.title}>{sentenceCase(title)}</SectionTitle>
        </View>
    )
}

const styles = StyleSheet.create({
    row: {
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        marginTop: SPACING.s,
        marginBottom: SPACING.m,
        paddingHorizontal: 4,
    },
    title: {
        flex: 1,
        marginBottom: 0,
    },
})
