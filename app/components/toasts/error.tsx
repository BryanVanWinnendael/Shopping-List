import useThemes from "@/hooks/themes/useThemes"
import { MascotArt } from "@/components/mascot"
import ToastCard from "@/components/toasts/toastCard"

type Props = {
    text1?: string
    text2?: string
}

export default function Error({ text1, text2 }: Props) {
    const { vars } = useThemes()

    return (
        <ToastCard
            text1={text1}
            text2={text2}
            backgroundColor={vars.dangerSoftColor}
            leading={<MascotArt mood="sad" size={32} />}
        />
    )
}
