import { Pencil } from "lucide-react-native"
import { RoundButton } from "@/components/ui"

type Props = {
    open?: () => void
}

export default function BottomSheetButton({ open }: Props) {
    return <RoundButton Icon={Pencil} label="Edit recipe" tone="surface" onPress={() => open?.()} />
}
