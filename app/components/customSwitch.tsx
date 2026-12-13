import { Switch } from "react-native"
import useThemes from "@/hooks/themes/useThemes"

type Props = {
    value: boolean
    onChange: (value: boolean) => void
    disabled?: boolean
}

// Native UISwitch: keep the system "off" track and only tint the "on" state with the accent color.
export default function CustomSwitch({ value, onChange, disabled = false }: Props) {
    const { vars } = useThemes()

    return <Switch value={value} onValueChange={onChange} disabled={disabled} trackColor={{ true: vars.accentColor }} />
}
