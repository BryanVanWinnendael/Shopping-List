import { Switch } from "react-native"
import useThemes from "@/hooks/themes/useThemes"

type Props = {
    value: boolean
    onChange: (value: boolean) => void
    disabled?: boolean
}

// Native switch: garden green when on, a warm quiet track when off.
export default function CustomSwitch({ value, onChange, disabled = false }: Props) {
    const { vars } = useThemes()

    return (
        <Switch
            value={value}
            onValueChange={onChange}
            disabled={disabled}
            trackColor={{ true: vars.accentColor, false: vars.secondaryBorderColor }}
            ios_backgroundColor={vars.secondaryBorderColor}
        />
    )
}
