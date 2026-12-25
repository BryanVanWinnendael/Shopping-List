import { Fragment } from "react"
import { ScrollView, StyleSheet, Text, View } from "react-native"
import { Image } from "expo-image"
import { RowDivider } from "@/components/ui"
import { CookingRecipe } from "@/features/cooking/types"
import SettingsModal from "@/features/settings/components/settingsModal"
import { BORDER_RADIUS_S, SPACING } from "@/theme/tokens"
import useThemes from "@/theme/useThemes"

type Props = {
    ingredients: CookingRecipe["ingredients"]
    visible: boolean
    onClose: () => void
}

export default function IngredientsModal({ ingredients, visible, onClose }: Props) {
    const { vars } = useThemes()

    return (
        <SettingsModal visible={visible} onClose={onClose} title="Ingredients">
            <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
                {ingredients.map(({ name, url }, index) => (
                    <Fragment key={index}>
                        {index > 0 && <RowDivider />}
                        <View style={styles.row}>
                            {url ? <Image source={url} style={styles.photo} contentFit="cover" /> : null}
                            {name ? <Text style={[styles.name, { color: vars.textColor }]}>{name}</Text> : null}
                        </View>
                    </Fragment>
                ))}
            </ScrollView>
        </SettingsModal>
    )
}

const styles = StyleSheet.create({
    list: {
        flexGrow: 0,
        flexShrink: 1,
        marginTop: SPACING.m,
    },
    row: {
        flexDirection: "row",
        alignItems: "center",
        gap: SPACING.m,
        paddingVertical: SPACING.m,
    },
    photo: {
        width: 56,
        height: 56,
        borderRadius: BORDER_RADIUS_S,
    },
    name: {
        flex: 1,
        fontSize: 19,
        lineHeight: 26,
    },
})
