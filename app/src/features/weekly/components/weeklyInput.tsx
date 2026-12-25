import Composer from "@/components/inputs/composer"

type Props = {
    createWeeklyProduct: () => void
    setProduct: (product: string) => void
    product: string
    loading: boolean
}

export default function WeeklyInput({ createWeeklyProduct, setProduct, product, loading }: Props) {
    return (
        <Composer
            placeholder="Add a weekly item"
            value={product}
            onChangeText={setProduct}
            returnKeyType="done"
            onSubmitEditing={() => {
                if (product) createWeeklyProduct()
            }}
            onSend={createWeeklyProduct}
            sendLabel="Add to weekly list"
            canSend={Boolean(product)}
            loading={loading}
        />
    )
}
