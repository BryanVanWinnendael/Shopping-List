import { CategoryRow } from "@/components/products-list/categories/categoryRow"
import { CronProduct } from "@/types/generated/models/cron_product"

type Props = {
    cronProduct: CronProduct
    open: (cronProduct: CronProduct) => void
}

export function BottomSheetButton({ cronProduct, open }: Props) {
    return (
        <CategoryRow
            name={cronProduct.product}
            category={cronProduct.category}
            detail={cronProduct.user ? `added by ${cronProduct.user}` : undefined}
            onPress={() => open(cronProduct)}
        />
    )
}
