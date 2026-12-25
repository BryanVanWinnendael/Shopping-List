import { StyleSheet, Text, View } from "react-native"
import useThemes from "@/theme/useThemes"
import { USERS_ARRAY } from "@/lib/constants"
import { User } from "@/types"
import { DISPLAY_FONT } from "@/theme/tokens"
import { TintKey } from "@/theme/palettes"

const AVATAR_TINTS: TintKey[] = ["mint", "sky", "peach", "lilac", "butter"]

/** Each person keeps the same tint everywhere, picked by their place in the users list. */
function userTint(user: User): TintKey {
    const index = Math.max(0, USERS_ARRAY.indexOf(user))
    return AVATAR_TINTS[index % AVATAR_TINTS.length]
}

/** Round initial on the person's tint. */
export default function Avatar({ user, size = 40 }: { user: User; size?: number }) {
    const { vars } = useThemes()
    const tint = userTint(user)

    return (
        <View
            style={[
                styles.avatar,
                { width: size, height: size, borderRadius: size / 2, backgroundColor: vars.tints[tint] },
            ]}
        >
            <Text style={[styles.initial, { fontSize: size * 0.42, color: vars.dots[tint] }]}>
                {String(user).charAt(0).toUpperCase()}
            </Text>
        </View>
    )
}

const styles = StyleSheet.create({
    avatar: {
        alignItems: "center",
        justifyContent: "center",
    },
    initial: {
        fontFamily: DISPLAY_FONT,
        fontWeight: "800",
    },
})
