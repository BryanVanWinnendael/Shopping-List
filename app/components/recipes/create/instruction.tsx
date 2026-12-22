import { StyleSheet, TextInput, View } from "react-native"

import useThemes from "@/hooks/themes/useThemes"
import { Card } from "@/components/ui"
import { StepBadge } from "@/components/recipes/details/instructions"
import { formStyles, RemoveButton } from "@/components/recipes/formParts"

type Props = {
    instruction: string
    index: number
    onUpdate: (index: number, value: string) => void
    onRemove: (index: number) => void
}

export default function Instruction({ instruction, index, onUpdate, onRemove }: Props) {
    const { vars, appearance } = useThemes()

    return (
        <Card style={styles.card}>
            <View style={styles.side}>
                <StepBadge number={index + 1} />
            </View>

            <TextInput
                value={instruction}
                onChangeText={(text) => onUpdate(index, text)}
                placeholder={`Step ${index + 1}`}
                placeholderTextColor={vars.secondaryTextColor}
                selectionColor={vars.accentColor}
                multiline
                textAlignVertical="top"
                scrollEnabled
                keyboardAppearance={appearance}
                style={[
                    formStyles.input,
                    styles.input,
                    {
                        backgroundColor: vars.secondaryBackgroundColor,
                        color: vars.textColor,
                    },
                ]}
            />

            <View style={styles.side}>
                <RemoveButton label={`Remove step ${index + 1}`} onPress={() => onRemove(index)} size={28} />
            </View>
        </Card>
    )
}

const styles = StyleSheet.create({
    card: {
        flexDirection: "row",
        alignItems: "flex-start",
        gap: 10,
        padding: 10,
    },
    side: {
        width: 30,
        height: 48,
        justifyContent: "center",
        alignItems: "center",
    },
    input: {
        flex: 1,
        minHeight: 48,
        maxHeight: 120,
        paddingHorizontal: 14,
        paddingVertical: 13,
        fontSize: 15,
        lineHeight: 21,
    },
})
