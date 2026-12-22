import {
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    type ScrollViewInstance,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native"
import { RefObject, useRef } from "react"
import { useRecipesStore } from "@/stores/useRecipesStore"
import MealTypeSegment from "@/components/recipes/mealTypeSegment"
import Field from "@/components/recipes/filter/field"
import CountriesFilter from "@/components/recipes/filter/countriesFilter"
import SheetHeader from "@/components/recipes/sheetHeader"
import useThemes from "@/hooks/themes/useThemes"
import CustomSwitch from "@/components/customSwitch"
import { MealType } from "@/types/generated/models/meal_type"
import AppBottomSheet, { BottomSheetRef } from "@/components/native/bottom-sheet/appBottomSheet"
import { Card, PillButton, RowDivider } from "@/components/ui"
import { formStyles } from "@/components/recipes/formParts"
import { SPACING } from "@/lib/theme"

type Props = {
    sheetRef: RefObject<BottomSheetRef | null>
    onClose: () => void
}

export default function BottomSheet({ sheetRef, onClose }: Props) {
    const { vars, appearance } = useThemes()

    const { activeFilter, updateFilter, setActiveFilter } = useRecipesStore()

    const scrollViewRef = useRef<ScrollViewInstance>(null)
    const maxTimeY = useRef(0)

    const handleMaxTimeFocus = () => {
        setTimeout(() => {
            scrollViewRef.current?.scrollTo({
                y: Math.max(0, maxTimeY.current - 90),
                animated: true,
            })
        }, 100)
    }

    return (
        <AppBottomSheet
            ref={sheetRef}
            index={-1}
            snapPoints={["55%", "70%"]}
            enablePanDownToClose
            onClose={onClose}
            backgroundMode="adaptive"
            backgroundColor={vars.backgroundColor}
        >
            <KeyboardAvoidingView
                style={styles.container}
                behavior={Platform.OS === "ios" ? "padding" : undefined}
                keyboardVerticalOffset={0}
            >
                <View style={styles.inner}>
                    <SheetHeader title="Filter recipes" />

                    <ScrollView
                        ref={scrollViewRef}
                        style={styles.scrollView}
                        contentContainerStyle={styles.scrollContent}
                        showsVerticalScrollIndicator={false}
                        keyboardShouldPersistTaps="handled"
                        keyboardDismissMode="interactive"
                    >
                        <View style={styles.fields}>
                            <Field label="Meal type">
                                <MealTypeSegment
                                    value={activeFilter.mealType}
                                    onChange={(v: MealType) =>
                                        updateFilter({
                                            mealType: v,
                                        })
                                    }
                                />
                            </Field>

                            {/* Both toggles grouped in one card with a hairline between them. */}
                            <Card style={styles.switchCard}>
                                <View style={styles.switchRow}>
                                    <View style={styles.switchTextBlock}>
                                        <Text style={[styles.switchTitle, { color: vars.textColor }]}>Public</Text>

                                        <Text style={[styles.switchSubtitle, { color: vars.secondaryTextColor }]}>
                                            Turn off to show only private recipes. When enabled, all recipes will be
                                            shown.
                                        </Text>
                                    </View>

                                    <CustomSwitch
                                        value={activeFilter.public}
                                        onChange={(v) =>
                                            updateFilter({
                                                public: v,
                                            })
                                        }
                                    />
                                </View>

                                <RowDivider />

                                <View style={styles.switchRow}>
                                    <View style={styles.switchTextBlock}>
                                        <Text style={[styles.switchTitle, { color: vars.textColor }]}>Saved</Text>

                                        <Text style={[styles.switchSubtitle, { color: vars.secondaryTextColor }]}>
                                            Only show recipes you saved from the online recipe section.
                                        </Text>
                                    </View>

                                    <CustomSwitch
                                        value={activeFilter.isSaved ?? false}
                                        onChange={(v) =>
                                            updateFilter({
                                                isSaved: v,
                                            })
                                        }
                                    />
                                </View>
                            </Card>

                            <Field label="Country">
                                <CountriesFilter />
                            </Field>

                            <View
                                onLayout={(event) => {
                                    maxTimeY.current = event.nativeEvent.layout.y
                                }}
                            >
                                <Field label="Max time (min)">
                                    <TextInput
                                        returnKeyType="done"
                                        placeholder="e.g. 30"
                                        placeholderTextColor={vars.secondaryTextColor}
                                        selectionColor={vars.accentColor}
                                        keyboardType="numeric"
                                        value={activeFilter.time?.toString() || ""}
                                        onFocus={handleMaxTimeFocus}
                                        onChangeText={(v) =>
                                            updateFilter({
                                                time: v ? parseInt(v, 10) : null,
                                            })
                                        }
                                        keyboardAppearance={appearance}
                                        style={[
                                            formStyles.input,
                                            {
                                                backgroundColor: vars.secondaryBackgroundColor,
                                                color: vars.textColor,
                                            },
                                        ]}
                                    />
                                </Field>
                            </View>
                        </View>
                    </ScrollView>

                    <View style={[styles.footer, { backgroundColor: vars.backgroundColor }]}>
                        <PillButton
                            label="Clear"
                            variant="ghost"
                            onPress={() =>
                                setActiveFilter({
                                    mealType: "Any",
                                    public: true,
                                    isSaved: false,
                                    country: "Any",
                                    time: null,
                                })
                            }
                        />

                        <PillButton label="Show results" onPress={onClose} style={styles.applyButton} />
                    </View>
                </View>
            </KeyboardAvoidingView>
        </AppBottomSheet>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    inner: {
        flex: 1,
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        paddingHorizontal: 20,
        paddingTop: SPACING.s,
        paddingBottom: 100,
    },
    fields: {
        gap: SPACING.xl,
    },
    switchCard: {
        paddingVertical: 4,
    },
    switchRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingVertical: SPACING.m,
    },
    switchTextBlock: {
        flex: 1,
        paddingRight: SPACING.l,
    },
    switchTitle: {
        fontSize: 16,
        fontWeight: "600",
    },
    switchSubtitle: {
        marginTop: 3,
        fontSize: 13,
        lineHeight: 18,
    },
    footer: {
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 0,
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        paddingHorizontal: 20,
        paddingTop: 10,
        paddingBottom: 10,
    },
    applyButton: {
        flex: 1,
    },
})
