import { useMemo, useState } from "react"
import { FlatList, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native"
import { ChevronDown, Globe, Search } from "lucide-react-native"
import { Country } from "@/features/recipes/types"
import useThemes from "@/theme/useThemes"
import { PressableScale } from "pressto"
import { PillButton, RowDivider, ScreenTitle } from "@/components/ui"
import { BORDER_RADIUS_L, BORDER_RADIUS_M, SPACING, HEADER_HEIGHT } from "@/theme/tokens"
import { COUNTRIES } from "@/features/recipes/constants"

type Props = {
    value?: Country | null
    onChange: (country: Country | null) => void
}

export default function CountryInput({ value, onChange }: Props) {
    const { vars, appearance } = useThemes()

    const [visible, setVisible] = useState(false)
    const [query, setQuery] = useState("")

    const filtered = useMemo(() => {
        const q = query.toLowerCase()
        return COUNTRIES.filter((c) => c.name.toLowerCase().includes(q))
    }, [query])

    return (
        <>
            <PressableScale
                onPress={() => setVisible(true)}
                accessibilityRole="button"
                accessibilityLabel={value?.name ? `Country: ${value.name}` : "Select country"}
                style={[styles.trigger, { backgroundColor: vars.secondaryBackgroundColor }]}
            >
                {value?.flag ? (
                    <Text style={styles.flag}>{value.flag}</Text>
                ) : (
                    <Globe size={20} strokeWidth={2.2} color={vars.dots.sky} />
                )}
                <Text
                    style={[styles.triggerText, { color: value?.name ? vars.textColor : vars.secondaryTextColor }]}
                    numberOfLines={1}
                >
                    {value?.name ?? "Select country"}
                </Text>
                <ChevronDown size={18} strokeWidth={2.3} color={vars.secondaryTextColor} />
            </PressableScale>

            {/* A sheet on iOS, so the form stays in view behind it. */}
            <Modal
                visible={visible}
                animationType="slide"
                presentationStyle="pageSheet"
                allowSwipeDismissal
                onRequestClose={() => setVisible(false)}
            >
                <View style={[styles.modal, { backgroundColor: vars.backgroundColor }]}>
                    <ScreenTitle title="Country" style={styles.modalTitle} />

                    <View style={[styles.searchField, { backgroundColor: vars.secondaryBackgroundColor }]}>
                        <Search size={18} strokeWidth={2.2} color={vars.secondaryTextColor} />
                        <TextInput
                            placeholder="Search country"
                            value={query}
                            onChangeText={setQuery}
                            style={[styles.searchInput, { color: vars.textColor }]}
                            placeholderTextColor={vars.secondaryTextColor}
                            selectionColor={vars.accentColor}
                            keyboardAppearance={appearance}
                        />
                    </View>

                    <View style={[styles.listCard, { backgroundColor: vars.surfaceColor }, vars.cardShadow]}>
                        <FlatList
                            data={filtered}
                            keyExtractor={(item) => item.name}
                            showsVerticalScrollIndicator={false}
                            automaticallyAdjustKeyboardInsets
                            keyboardShouldPersistTaps="handled"
                            style={styles.list}
                            ItemSeparatorComponent={() => <RowDivider inset={SPACING.l + 34} />}
                            ListHeaderComponent={
                                <>
                                    <Pressable
                                        onPress={() => {
                                            onChange(null)
                                            setVisible(false)
                                            setQuery("")
                                        }}
                                        accessibilityRole="button"
                                        style={styles.row}
                                    >
                                        <View style={styles.rowIcon}>
                                            <Globe size={20} strokeWidth={2.2} color={vars.secondaryTextColor} />
                                        </View>
                                        <Text style={[styles.rowText, { color: vars.secondaryTextColor }]}>None</Text>
                                    </Pressable>
                                    <RowDivider inset={SPACING.l + 34} />
                                </>
                            }
                            renderItem={({ item }) => (
                                <PressableScale
                                    onPress={() => {
                                        onChange(item)
                                        setVisible(false)
                                        setQuery("")
                                    }}
                                    accessibilityRole="button"
                                    accessibilityLabel={item.name}
                                    accessibilityState={{ selected: value?.name === item.name }}
                                    style={styles.row}
                                >
                                    <View style={styles.rowIcon}>
                                        <Text style={styles.rowFlag}>{item.flag}</Text>
                                    </View>
                                    <Text
                                        style={[
                                            styles.rowText,
                                            {
                                                color: vars.textColor,
                                                fontWeight: value?.name === item.name ? "700" : "400",
                                            },
                                        ]}
                                    >
                                        {item.name}
                                    </Text>
                                </PressableScale>
                            )}
                        />
                    </View>

                    <PillButton label="Close" variant="ghost" onPress={() => setVisible(false)} style={styles.close} />
                </View>
            </Modal>
        </>
    )
}

const styles = StyleSheet.create({
    trigger: {
        minHeight: 48,
        borderRadius: BORDER_RADIUS_M,
        borderCurve: "continuous",
        paddingHorizontal: 16,
        paddingVertical: 10,
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
    },
    flag: {
        fontSize: 20,
    },
    triggerText: {
        flex: 1,
        fontSize: 16,
    },
    modal: {
        flex: 1,
        paddingHorizontal: SPACING.l,
        paddingBottom: SPACING.xl,
        paddingTop: Platform.OS === "ios" ? SPACING.xl : HEADER_HEIGHT - 40,
    },
    modalTitle: {
        marginBottom: SPACING.l,
    },
    searchField: {
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        minHeight: 48,
        paddingHorizontal: 16,
        borderRadius: BORDER_RADIUS_M,
        borderCurve: "continuous",
        marginBottom: SPACING.m,
    },
    searchInput: {
        flex: 1,
        fontSize: 16,
        paddingVertical: 12,
    },
    listCard: {
        flex: 1,
        borderRadius: BORDER_RADIUS_L,
        borderCurve: "continuous",
    },
    list: {
        flex: 1,
        borderRadius: BORDER_RADIUS_L,
        borderCurve: "continuous",
        overflow: "hidden",
    },
    row: {
        flexDirection: "row",
        alignItems: "center",
        minHeight: 50,
        paddingHorizontal: SPACING.l,
        gap: SPACING.m,
    },
    rowIcon: {
        width: 22,
        alignItems: "center",
    },
    rowFlag: {
        fontSize: 20,
    },
    rowText: {
        flex: 1,
        fontSize: 16,
    },
    close: {
        marginTop: SPACING.m,
    },
})
