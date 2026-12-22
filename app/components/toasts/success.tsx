import { ActivityIndicator } from "react-native"
import useThemes from "@/hooks/themes/useThemes"
import { MascotArt } from "@/components/mascot"
import ToastCard from "@/components/toasts/toastCard"

type Props = {
    text1?: string
    text2?: string
}

export default function Success({ text1, text2 }: Props) {
    const { vars } = useThemes()

    const isLoading = text1 && text1.includes("...")

    return (
        <ToastCard
            text1={text1}
            text2={text2}
            backgroundColor={vars.tints.mint}
            leading={
                isLoading ? (
                    <ActivityIndicator size="small" color={vars.dots.mint} />
                ) : (
                    <MascotArt mood="happy" size={32} />
                )
            }
        />
    )
}
