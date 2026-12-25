import { memo, useCallback, useRef } from "react"
import { StyleSheet } from "react-native"
import {
    CakeSlice,
    Cookie,
    CupSoda,
    EggFried,
    ListFilter,
    LucideIcon,
    Salad,
    Sandwich,
    Shapes,
    Soup,
    UtensilsCrossed,
} from "lucide-react-native"
import { useBottomSheet } from "@/components/bottom-sheet/useBottomSheet"
import FloatingButton from "@/components/floatingButton"
import FilterSheet, { FilterSection } from "@/features/recipes/components/filter/filterSheet"
import OptionRows, { FilterOption } from "@/features/recipes/components/filter/optionRows"
import { TintBadge } from "@/components/ui"
import { NO_FILTER } from "@/features/online-recipes/hooks/useOnlineRecipes"
import { DOCK_BOTTOM, DOCK_GAP, FAB_SIZE } from "@/theme/tokens"
import { OnlineRecipeFilter } from "@/types/generated/models/online_recipe_filter"
import { TintKey } from "@/theme/palettes"
import { COURSES, DISHES, KITCHENS, SPECIALS } from "@/features/online-recipes/filterOptions"

type GroupKey = keyof OnlineRecipeFilter

// In the order of a day, so the ones people look for most come first.
const COURSE_TILES: { value: string; Icon: LucideIcon; tint: TintKey }[] = [
    { value: "ontbijt", Icon: EggFried, tint: "butter" },
    { value: "lunch", Icon: Sandwich, tint: "mint" },
    { value: "hoofdgerecht", Icon: UtensilsCrossed, tint: "peach" },
    { value: "dessert", Icon: CakeSlice, tint: "lilac" },
    { value: "voorgerecht", Icon: Salad, tint: "mint" },
    { value: "hapje", Icon: Cookie, tint: "butter" },
    { value: "bijgerecht", Icon: Soup, tint: "peach" },
    { value: "drankje", Icon: CupSoda, tint: "sky" },
    { value: "nvt", Icon: Shapes, tint: "lilac" },
]

// Only for kitchens of one country; a region has no flag.
const KITCHEN_FLAGS: Record<string, string> = {
    belgisch: "🇧🇪",
    frans: "🇫🇷",
    grieks: "🇬🇷",
    indisch: "🇮🇳",
    italiaans: "🇮🇹",
    mexicaans: "🇲🇽",
    spaans: "🇪🇸",
    thais: "🇹🇭",
    usa: "🇺🇸",
    vietnamesees: "🇻🇳",
}

// The lists are ordered by their Dutch values; people read the English labels. "Other" goes last.
const byLabel = (options: FilterOption[]) =>
    [...options].sort((a, b) => Number(a.value === "nvt") - Number(b.value === "nvt") || a.label.localeCompare(b.label))

type Group = { key: GroupKey; title: string; options: FilterOption[]; rows?: number; shape?: "tile" }

const GROUPS: Group[] = [
    {
        key: "courses",
        title: "Meal",
        shape: "tile",
        options: COURSE_TILES.map(({ value, Icon, tint }) => ({
            value,
            label: COURSES.find((course) => course.value === value)?.label ?? value,
            leading: <TintBadge Icon={Icon} tint={tint} size={38} />,
        })),
    },
    {
        key: "kitchens",
        title: "Kitchen",
        rows: 2,
        options: byLabel(KITCHENS.map((kitchen) => ({ ...kitchen, flag: KITCHEN_FLAGS[kitchen.value] }))),
    },
    { key: "specials", title: "Diet", options: byLabel(SPECIALS) },
    { key: "dishes", title: "Dish", rows: 3, options: byLabel(DISHES) },
]

const countAll = (filter: OnlineRecipeFilter) => GROUPS.reduce((total, { key }) => total + filter[key].length, 0)

type Props = {
    /** False while the screen slides in; the sheet is built after that. */
    ready: boolean
    filter: OnlineRecipeFilter
    /** How many recipes are left. Null while the website is still being asked. */
    total: number | null
    onChange: (filter: OnlineRecipeFilter) => void
}

export default function OnlineRecipeFilters({ ready, filter, total, onChange }: Props) {
    const { sheetRef, open } = useBottomSheet()
    const count = countAll(filter)

    // Through a ref, so a tap only draws the group it's in again.
    const filterRef = useRef(filter)
    filterRef.current = filter

    const toggle = useCallback(
        (key: GroupKey, value: string) => {
            const picked = filterRef.current[key]
            const next = picked.includes(value) ? picked.filter((item) => item !== value) : [...picked, value]

            filterRef.current = { ...filterRef.current, [key]: next }
            onChange(filterRef.current)
        },
        [onChange]
    )

    return (
        <>
            <FloatingButton
                Icon={ListFilter}
                label="Filter recipes"
                count={count}
                onPress={open}
                style={styles.aboveStyleButton}
            />

            {ready && (
                <FilterSheet sheetRef={sheetRef} count={count} total={total} onClear={() => onChange(NO_FILTER)}>
                    {GROUPS.map((group) => (
                        <FilterGroup key={group.key} group={group} selected={filter[group.key]} onToggle={toggle} />
                    ))}
                </FilterSheet>
            )}
        </>
    )
}

const FilterGroup = memo(function FilterGroup({
    group,
    selected,
    onToggle,
}: {
    group: Group
    selected: string[]
    onToggle: (key: GroupKey, value: string) => void
}) {
    const summary = group.options
        .filter(({ value }) => selected.includes(value))
        .map(({ label }) => label)
        .join(", ")

    return (
        <FilterSection title={group.title} summary={summary}>
            <OptionRows
                options={group.options}
                selected={selected}
                onToggle={(value) => onToggle(group.key, value)}
                rows={group.rows}
                shape={group.shape}
            />
        </FilterSection>
    )
})

const styles = StyleSheet.create({
    aboveStyleButton: {
        bottom: DOCK_BOTTOM + FAB_SIZE + DOCK_GAP,
    },
})
