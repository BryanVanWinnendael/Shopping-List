import { useState } from "react"
import { Modal, StyleSheet } from "react-native"
import { useReducedMotion } from "react-native-reanimated"
import { ChefHat } from "lucide-react-native"
import { PillButton } from "@/components/ui"
import CookingMode from "@/features/cooking/components/cookingMode"
import { CookingRecipe } from "@/features/cooking/types"
import { useModalState } from "@/hooks/useModalState"
import { SPACING } from "@/theme/tokens"

/** The button on a recipe that opens its steps one by one, full screen. */
export default function StartCooking({ recipe }: { recipe: CookingRecipe }) {
    const { visible, open, close } = useModalState()
    const reduceMotion = useReducedMotion()
    // Closed halfway, it opens on the same step again.
    const [page, setPage] = useState(0)

    const finish = () => {
        setPage(0)
        close()
    }

    return (
        <>
            <PillButton
                label={page > 0 ? "Continue cooking" : "Start cooking"}
                Icon={ChefHat}
                onPress={open}
                style={styles.button}
            />

            <Modal
                visible={visible}
                animationType={reduceMotion ? "fade" : "slide"}
                statusBarTranslucent
                navigationBarTranslucent
                onRequestClose={close}
            >
                <CookingMode recipe={recipe} page={page} setPage={setPage} onClose={close} onFinish={finish} />
            </Modal>
        </>
    )
}

const styles = StyleSheet.create({
    button: {
        marginBottom: SPACING.l,
    },
})
