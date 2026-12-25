import { ActivityIndicator } from "react-native"
import { ToastConfig } from "react-native-toast-message"
import { MascotArt } from "@/components/mascotArt"
import ToastCard from "@/components/toasts/toastCard"
import useThemes from "@/theme/useThemes"

type Props = {
    text1?: string
    text2?: string
}

function SuccessToast(props: Props) {
    const { vars } = useThemes()
    // "Saving Recipe..." is still busy.
    const isLoading = props.text1?.includes("...")

    return (
        <ToastCard
            {...props}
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

function ErrorToast(props: Props) {
    const { vars } = useThemes()

    return <ToastCard {...props} backgroundColor={vars.dangerSoftColor} leading={<MascotArt mood="sad" size={32} />} />
}

/** The types that `Toast.show` takes. */
export const TOAST_CONFIG: ToastConfig = {
    success: ({ text1, text2 }) => <SuccessToast text1={text1} text2={text2} />,
    error: ({ text1, text2 }) => <ErrorToast text1={text1} text2={text2} />,
}
