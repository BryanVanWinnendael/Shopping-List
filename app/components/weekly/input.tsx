import Composer from "@/components/inputs/composer"

type Props = {
    createCronProduct: () => void
    setProduct: (product: string) => void
    product: string
    loading: boolean
}

export default function Input({ createCronProduct, setProduct, product, loading }: Props) {
    return (
        <Composer
            placeholder="Add a weekly item"
            value={product}
            onChangeText={setProduct}
            returnKeyType="done"
            onSubmitEditing={() => {
                if (product) createCronProduct()
            }}
            onSend={createCronProduct}
            sendLabel="Add to weekly list"
            canSend={Boolean(product)}
            loading={loading}
        />
    )
}
