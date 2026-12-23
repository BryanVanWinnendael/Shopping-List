import { CategoryRow } from "@/components/products-list/categories/categoryRow"
import { WeeklyProduct } from "@/types/generated/models/weekly_product"

type Props = {
    weeklyProduct: WeeklyProduct
    open: (weeklyProduct: WeeklyProduct) => void
}

export function BottomSheetButton({ weeklyProduct, open }: Props) {
    return (
        <CategoryRow
            name={weeklyProduct.product}
            category={weeklyProduct.category}
            detail={weeklyProduct.user ? `added by ${weeklyProduct.user}` : undefined}
            onPress={() => open(weeklyProduct)}
        />
    )
}
