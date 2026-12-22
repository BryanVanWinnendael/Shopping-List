import { CategoryRow } from "@/components/products-list/categories/categoryRow"
import { Product } from "@/types/list"

type Props = {
    product: Product
    open: (product: Product) => void
}

export function BottomSheetButton({ product, open }: Props) {
    return (
        <CategoryRow
            name={product.name}
            category={product.category}
            detail={`added by ${product.user}`}
            onPress={() => open(product)}
        />
    )
}
