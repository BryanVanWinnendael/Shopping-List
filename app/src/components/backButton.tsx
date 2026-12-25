import { ChevronLeft } from "lucide-react-native"
import { router } from "expo-router"
import { RoundButton } from "@/components/ui"

export default function BackButton() {
    return <RoundButton Icon={ChevronLeft} label="Back" tone="surface" onPress={() => router.back()} />
}
