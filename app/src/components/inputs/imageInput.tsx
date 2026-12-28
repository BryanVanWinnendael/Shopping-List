import { LayoutChangeEvent, Pressable, StyleSheet, Text, View } from "react-native"
import Animated, {
    Easing,
    Extrapolation,
    interpolate,
    useAnimatedStyle,
    useSharedValue,
    withSpring,
    withTiming,
} from "react-native-reanimated"
import * as ImagePicker from "expo-image-picker"
import { PressableScale } from "pressto"
import { useRef, useState } from "react"
import useThemes from "@/theme/useThemes"
import { useCameraPermissions } from "expo-camera"
import { Camera, ImagePlus, Images } from "lucide-react-native"
import {
    BORDER_RADIUS_FULL,
    BORDER_RADIUS_S,
    COMPOSER_BUTTON_INSET,
    COMPOSER_BUTTON_SIZE,
    COMPOSER_MIN_HEIGHT,
    DISPLAY_FONT,
    SPACING,
} from "@/theme/tokens"
import CameraModal from "@/components/inputs/cameraModal"
import { compressImage } from "@/components/inputs/compressImage"
import LiquidGlassView from "@/components/liquidGlassView"
import { showProblem } from "@/lib/toast"

type Props = {
    onPick: (uri: string, image: ImagePicker.ImagePickerAsset) => void
    /** "list": inside the composer, "row": at the start of a form row, "recipe": a labelled button. */
    type: "list" | "row" | "recipe"
    onFocus?: () => void
    onBlur?: () => void
}

const MENU_WIDTH = 250
const MENU_ROW_HEIGHT = 52
const MENU_HEIGHT = MENU_ROW_HEIGHT * 2 + SPACING.s * 2
const MENU_START_SCALE = 0.2
// Same corners as the composer bar, which the open menu lines up with.
const SURFACE_RADIUS = COMPOSER_MIN_HEIGHT / 2

// Fitted to a recording of the iOS glass menu this copies: it opens critically
// damped (no bounce) and closes about twice as fast.
const OPEN_SPRING = { mass: 1, stiffness: 576, damping: 48 }
const CLOSE_SPRING = { mass: 1, stiffness: 1444, damping: 65, overshootClamping: true }
const CONTENT_IN = { duration: 150, easing: Easing.linear }
const CONTENT_OUT = { duration: 60, easing: Easing.linear }

/**
 * Photo button that itself grows into the "Camera / Photos" menu and
 * shrinks back into the button, like the iOS glass menus. One progress value
 * drives the shape on the UI thread, so a tap halfway simply turns it around.
 */
export default function ImageInput({ onPick, type, onFocus = () => {}, onBlur = () => {} }: Props) {
    const isList = type === "list"
    const isIconOnly = type !== "recipe"
    const { vars, theme } = useThemes()

    const compress = async (uri: string) => {
        try {
            const image = await compressImage(uri)
            onPick(image.uri, image)
        } catch (error) {
            if (__DEV__) console.warn("Couldn't make the photo smaller", error)
            showProblem("Couldn't use this photo", "Try another one.")
        }
    }
    const [permission, requestPermission] = useCameraPermissions()

    // The recipe forms can hold many of these, so they mount the menu on the
    // first touch and keep it. The composer has just one: ready from the start.
    const [menuMounted, setMenuMounted] = useState(isList)
    const [menuOpen, setMenuOpen] = useState(false)
    const [cameraVisible, setCameraVisible] = useState(false)

    const menuLaidOut = useRef(false)
    const openOnLayout = useRef(false)

    const outset = isList ? COMPOSER_BUTTON_INSET : 0

    const progress = useSharedValue(0)
    const contentOpacity = useSharedValue(0)
    const buttonWidth = useSharedValue(COMPOSER_BUTTON_SIZE)
    const buttonHeight = useSharedValue(COMPOSER_BUTTON_SIZE)

    const surfaceStyle = useAnimatedStyle(() => ({
        width: interpolate(progress.get(), [0, 1], [buttonWidth.get(), MENU_WIDTH]),
        height: interpolate(progress.get(), [0, 1], [buttonHeight.get(), MENU_HEIGHT]),
        // The button is flat; the glass takes over as it starts to grow.
        opacity: interpolate(progress.get(), [0, 0.12], [0, 1], Extrapolation.CLAMP),
        // Inside the composer the menu slides out to the bar's own corner.
        transform: [{ translateX: -outset * progress.get() }, { translateY: outset * progress.get() }],
    }))

    // The rows are laid out once at full size and scale along with the surface.
    const contentStyle = useAnimatedStyle(() => ({
        opacity: contentOpacity.get(),
        transform: [{ scale: interpolate(progress.get(), [0, 1], [MENU_START_SCALE, 1]) }],
    }))

    const buttonStyle = useAnimatedStyle(() => ({
        opacity: interpolate(progress.get(), [0, 0.15], [1, 0], Extrapolation.CLAMP),
    }))

    const handleButtonLayout = (event: LayoutChangeEvent) => {
        buttonWidth.set(event.nativeEvent.layout.width)
        buttonHeight.set(event.nativeEvent.layout.height)
    }

    const prepareMenu = () => setMenuMounted(true)

    const animateMenuIn = () => {
        progress.set(withSpring(1, OPEN_SPRING))
        contentOpacity.set(withTiming(1, CONTENT_IN))
    }

    const handleMenuLayout = () => {
        menuLaidOut.current = true
        if (!openOnLayout.current) return

        openOnLayout.current = false
        animateMenuIn()
    }

    const openMenu = () => {
        onFocus()

        setMenuMounted(true)
        setMenuOpen(true)

        // A very quick first tap can beat the mount; don't animate a menu that isn't there yet.
        if (menuLaidOut.current) animateMenuIn()
        else openOnLayout.current = true
    }

    const closeMenu = () => {
        onBlur()

        openOnLayout.current = false
        setMenuOpen(false)
        progress.set(withSpring(0, CLOSE_SPRING))
        contentOpacity.set(withTiming(0, CONTENT_OUT))
    }

    const pickImageLibrary = async () => {
        closeMenu()

        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ["images"],
            quality: 1,
        })

        if (!result.canceled) {
            compress(result.assets[0].uri)
        }
    }

    const openCamera = async () => {
        closeMenu()

        if (!permission?.granted) {
            const result = await requestPermission()

            if (!result.granted) {
                return
            }
        }

        setCameraVisible(true)
    }

    const renderMenu = () => (
        <>
            {menuOpen && <Pressable onPress={closeMenu} accessibilityLabel="Close menu" style={styles.menuBackdrop} />}

            {menuMounted && (
                <Animated.View pointerEvents={menuOpen ? "box-none" : "none"} style={[styles.surface, surfaceStyle]}>
                    <LiquidGlassView key={theme} style={styles.glass}>
                        {null}
                    </LiquidGlassView>

                    <Animated.View
                        onLayout={handleMenuLayout}
                        pointerEvents={menuOpen ? "auto" : "none"}
                        accessibilityElementsHidden={!menuOpen}
                        importantForAccessibility={menuOpen ? "auto" : "no-hide-descendants"}
                        style={[styles.menuContent, contentStyle]}
                    >
                        <PressableScale onPress={openCamera} accessibilityRole="button" style={styles.menuItem}>
                            <Camera size={22} color={vars.textColor} strokeWidth={2} />
                            <Text style={[styles.menuText, { color: vars.textColor }]}>Camera</Text>
                        </PressableScale>

                        <PressableScale onPress={pickImageLibrary} accessibilityRole="button" style={styles.menuItem}>
                            <Images size={22} color={vars.textColor} strokeWidth={2} />
                            <Text style={[styles.menuText, { color: vars.textColor }]}>Photos</Text>
                        </PressableScale>
                    </Animated.View>
                </Animated.View>
            )}
        </>
    )

    return (
        <View style={isIconOnly ? styles.iconContainer : styles.recipeContainer}>
            <Animated.View
                onLayout={handleButtonLayout}
                accessibilityElementsHidden={menuOpen}
                importantForAccessibility={menuOpen ? "no-hide-descendants" : "auto"}
                style={buttonStyle}
            >
                <PressableScale
                    onPressIn={prepareMenu}
                    onPress={openMenu}
                    accessibilityRole="button"
                    accessibilityLabel="Add image"
                    style={[
                        isIconOnly ? styles.iconButton : styles.recipeButton,
                        type === "row" && styles.rowButton,
                        { backgroundColor: vars.secondaryBackgroundColor },
                    ]}
                >
                    <ImagePlus size={isIconOnly ? 20 : 17} color={vars.textColor} strokeWidth={2.2} />

                    {!isIconOnly && <Text style={[styles.recipeButtonText, { color: vars.textColor }]}>Add image</Text>}
                </PressableScale>
            </Animated.View>

            {renderMenu()}
            <CameraModal visible={cameraVisible} onClose={() => setCameraVisible(false)} onPhoto={compress} />
        </View>
    )
}

const styles = StyleSheet.create({
    iconContainer: {
        width: COMPOSER_BUTTON_SIZE,
        height: COMPOSER_BUTTON_SIZE,
        zIndex: 100,
    },
    recipeContainer: {
        marginTop: SPACING.m,
        zIndex: 100,
    },
    iconButton: {
        width: COMPOSER_BUTTON_SIZE,
        height: COMPOSER_BUTTON_SIZE,
        borderRadius: BORDER_RADIUS_FULL,
        alignItems: "center",
        justifyContent: "center",
    },
    // The same tile the picked photo will fill.
    rowButton: {
        borderRadius: BORDER_RADIUS_S,
        borderCurve: "continuous",
    },
    surface: {
        position: "absolute",
        left: 0,
        bottom: 0,
        zIndex: 200,
    },
    glass: {
        ...StyleSheet.absoluteFill,
        borderRadius: SURFACE_RADIUS,
        borderCurve: "continuous",
    },
    menuContent: {
        position: "absolute",
        top: 0,
        left: 0,
        width: MENU_WIDTH,
        height: MENU_HEIGHT,
        padding: SPACING.s,
        transformOrigin: "top left",
    },
    menuItem: {
        height: MENU_ROW_HEIGHT,
        flexDirection: "row",
        alignItems: "center",
        gap: SPACING.l,
        paddingHorizontal: SPACING.l,
    },
    menuText: {
        fontFamily: DISPLAY_FONT,
        fontSize: 17,
        fontWeight: "500",
    },
    recipeButton: {
        minHeight: 44,
        paddingHorizontal: SPACING.l,
        borderRadius: BORDER_RADIUS_FULL,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: SPACING.s,
    },
    recipeButtonText: {
        fontFamily: DISPLAY_FONT,
        fontSize: 15,
        fontWeight: "700",
    },
    menuBackdrop: {
        position: "absolute",
        top: -1000,
        left: -1000,
        right: -1000,
        bottom: -1000,
        zIndex: 150,
    },
})
