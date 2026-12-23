import { View } from "react-native"
import { FlaskConical, ListX } from "lucide-react-native"
import { useSettingsStore } from "@/stores/useSettingsStore"
import { CATEGORY_ORDER } from "@/lib/constants"
import { createTestProduct, deleteProduct } from "@/lib/firebase"
import uuid from "react-native-uuid"
import { useProductsListStore } from "@/stores/useProductsListStore"
import { RowDivider } from "@/components/ui"
import { ROW_DIVIDER_INSET, RowPill, SettingsRow } from "@/components/settings/row"

export default function TestList() {
    const { user } = useSettingsStore()
    const { products } = useProductsListStore()

    const handleAddTestList = async () => {
        if (!user) return

        await Promise.all(
            CATEGORY_ORDER.map((category) =>
                createTestProduct({
                    id: uuid.v4(),
                    name: category,
                    type: "text",
                    user: user,
                    date: Date.now(),
                    category,
                })
            )
        )
    }

    const handleRemoveTestList = async () => {
        if (!products) return

        for (const item of Object.values(products)) {
            await deleteProduct(item)
        }
    }

    return (
        <View>
            <SettingsRow
                Icon={FlaskConical}
                tint="lilac"
                title="Add test list"
                subtitle="One product for every category"
                right={<RowPill label="Add" onPress={handleAddTestList} accessibilityLabel="Add test items" />}
            />

            <RowDivider inset={ROW_DIVIDER_INSET} />

            <SettingsRow
                Icon={ListX}
                tint="lilac"
                title="Remove test list"
                subtitle="Deletes every product in the list"
                right={<RowPill label="Remove" onPress={handleRemoveTestList} accessibilityLabel="Remove all items" />}
            />
        </View>
    )
}
