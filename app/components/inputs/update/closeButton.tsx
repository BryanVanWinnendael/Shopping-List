import { X } from "lucide-react-native"
import { RoundButton } from "@/components/ui"

type Props = {
    close: () => void
}

export default function CloseButton({ close }: Props) {
    return <RoundButton Icon={X} label="Close" onPress={close} size={36} />
}
