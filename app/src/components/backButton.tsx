import { ChevronLeft } from "lucide-react-native"
import { router } from "expo-router"
import { RoundButton } from "@/components/ui"

type Props = {
    /** Runs right before going back. */
    onLeave?: () => void
}

export default function BackButton({ onLeave }: Props) {
    const goBack = () => {
        onLeave?.()
        router.back()
    }

    return <RoundButton Icon={ChevronLeft} label="Back" tone="surface" onPress={goBack} />
}
