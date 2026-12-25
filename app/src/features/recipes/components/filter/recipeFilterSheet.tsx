import { RefObject } from "react"
import { StyleSheet, View } from "react-native"
import { Globe, Lock } from "lucide-react-native"
import { BottomSheetRef } from "@/components/bottom-sheet/appBottomSheet"
import CustomSwitch from "@/components/customSwitch"
import FilterSheet, { FilterSection } from "@/features/recipes/components/filter/filterSheet"
import Option from "@/features/recipes/components/filter/option"
import OptionRows from "@/features/recipes/components/filter/optionRows"
import { MEAL_ICONS } from "@/features/recipes/components/mealIcon"
import { ROW_DIVIDER_INSET, SettingsRow } from "@/features/settings/components/row"
import { Card, RowDivider, TintBadge } from "@/components/ui"
import { useRecipesFilter } from "@/features/recipes/hooks/useRecipesFilter"
import { SPACING } from "@/theme/tokens"
import { useRecipesStore } from "@/features/recipes/useRecipesStore"
import { MealType } from "@/types/generated/models/meal_type"
import { TintKey } from "@/theme/palettes"
import { COUNTRIES } from "@/features/recipes/constants"

const MEALS: { type: MealType; tint: TintKey }[] = [
    { type: "Breakfast", tint: "butter" },
    { type: "Lunch", tint: "mint" },
    { type: "Dinner", tint: "peach" },
    { type: "Dessert", tint: "lilac" },
]

const TIMES = [15, 30, 45, 60]

const FLAGS = new Map(COUNTRIES.map(({ name, flag }) => [name.toLowerCase(), flag]))

type Props = {
    sheetRef: RefObject<BottomSheetRef | null>
    countries: string[]
}

export default function RecipeFilterSheet({ sheetRef, countries }: Props) {
    const { filter, count, update, clear } = useRecipesFilter()
    const total = useRecipesStore((state) => state.total)

    const country = filter.country && filter.country !== "Any" ? filter.country : null
    // A remembered country that no recipe has anymore still has to be visible to take off.
    const countryOptions = (country && !countries.includes(country) ? [country, ...countries] : countries).map(
        (name) => ({ value: name, label: name, flag: FLAGS.get(name.trim().toLowerCase()) })
    )
    // A time typed in an older version stays visible, so it can be taken off.
    const times = filter.time && !TIMES.includes(filter.time) ? [...TIMES, filter.time].sort((a, b) => a - b) : TIMES

    return (
        <FilterSheet sheetRef={sheetRef} count={count} total={total} onClear={clear}>
            <FilterSection title="Meal">
                <View style={styles.row}>
                    {MEALS.map(({ type, tint }) => {
                        const active = filter.mealType === type

                        return (
                            <Option
                                key={type}
                                shape="tile"
                                label={type}
                                active={active}
                                leading={<TintBadge Icon={MEAL_ICONS[type]} tint={tint} size={38} />}
                                onPress={() => update({ mealType: active ? "Any" : type })}
                                style={styles.equal}
                            />
                        )
                    })}
                </View>
            </FilterSection>

            <FilterSection title="Ready within">
                <View style={styles.row}>
                    {times.map((minutes) => {
                        const active = filter.time === minutes

                        return (
                            <Option
                                key={minutes}
                                label={minutes === 60 ? "1 hour" : `${minutes} min`}
                                accessibilityLabel={`Ready within ${minutes} minutes`}
                                active={active}
                                onPress={() => update({ time: active ? null : minutes })}
                                style={styles.equal}
                            />
                        )
                    })}
                </View>
            </FilterSection>

            {countryOptions.length > 0 && (
                <FilterSection title="Country">
                    <OptionRows
                        options={countryOptions}
                        selected={country ? [country] : []}
                        onToggle={(name) => update({ country: name === country ? "Any" : name })}
                    />
                </FilterSection>
            )}

            <Card style={styles.card}>
                <SettingsRow
                    Icon={Lock}
                    tint="peach"
                    title="Only private"
                    subtitle="Recipes only you can see"
                    right={
                        <CustomSwitch
                            value={!filter.public}
                            onChange={(onlyPrivate) => update({ public: !onlyPrivate })}
                        />
                    }
                />
                <RowDivider inset={ROW_DIVIDER_INSET} />
                <SettingsRow
                    Icon={Globe}
                    tint="sky"
                    title="Only from online"
                    subtitle="Recipes saved from the online recipes"
                    right={<CustomSwitch value={filter.isSaved ?? false} onChange={(isSaved) => update({ isSaved })} />}
                />
            </Card>
        </FilterSheet>
    )
}

const styles = StyleSheet.create({
    row: {
        flexDirection: "row",
        gap: SPACING.s,
    },
    equal: {
        flex: 1,
    },
    card: {
        padding: 0,
    },
})
