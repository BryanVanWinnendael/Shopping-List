import { Modal, Pressable, StyleSheet, Text, View } from "react-native"
import Animated, { Easing, useAnimatedStyle, useSharedValue, withSpring, withTiming } from "react-native-reanimated"
import { scheduleOnRN } from "react-native-worklets"
import * as ImagePicker from "expo-image-picker"
import { PressableScale } from "pressto"
import { SaveFormat, useImageManipulator } from "expo-image-manipulator"
import { useEffect, useRef, useState } from "react"
import useThemes from "@/hooks/themes/useThemes"
import { type CameraType, CameraView, useCameraPermissions } from "expo-camera"
import { Camera, ImagePlus, RotateCcw, X } from "lucide-react-native"
import {
    BORDER_RADIUS_FULL,
    BORDER_RADIUS_L,
    BORDER_RADIUS_M,
    DISPLAY_FONT,
    FAB_ICON_SIZE,
    FAB_SIZE,
    SPACING,
} from "@/lib/theme"
import LiquidGlassView from "@/components/native/liquidGlassView"

type Props = {
    onPick: (uri: string, image: ImagePicker.ImagePickerAsset) => void
    type: "list" | "recipe"
    onFocus?: () => void
    onBlur?: () => void
}

const FIFTEEN_MB = 15 * 1024 * 1024

const MENU_START_SCALE = 0.82
const MENU_SPRING = { duration: 300, dampingRatio: 0.8 }
const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1)

export default function ImageInput({ onPick, type, onFocus = () => {}, onBlur = () => {} }: Props) {
    const { vars, theme } = useThemes()

    const [permission, requestPermission] = useCameraPermissions()

    const [pickedUri, setPickedUri] = useState<string | null>(null)
    const [menuVisible, setMenuVisible] = useState(false)
    const [cameraVisible, setCameraVisible] = useState(false)
    const [facing, setFacing] = useState<CameraType>("back")

    const cameraRef = useRef<CameraView>(null)

    /*
     * Only animate scale.
     *
     * Do NOT animate opacity on a parent of GlassView.
     */
    const menuScale = useSharedValue(MENU_START_SCALE)
    const menuStyle = useAnimatedStyle(() => ({
        transform: [{ scale: menuScale.get() }],
    }))

    const manipulator = useImageManipulator(pickedUri ?? "")

    const openMenu = () => {
        onFocus()

        setMenuVisible(true)

        menuScale.set(MENU_START_SCALE)
        menuScale.set(withSpring(1, MENU_SPRING))
    }

    const closeMenu = () => {
        onBlur()

        menuScale.set(
            withTiming(0.96, { duration: 90, easing: EASE_OUT }, (finished) => {
                if (finished) scheduleOnRN(setMenuVisible, false)
            })
        )
    }

    const pickImageLibrary = async () => {
        closeMenu()

        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ["images"],
            quality: 1,
        })

        if (!result.canceled) {
            const asset = result.assets[0]

            setPickedUri(asset.uri)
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

    const takePhoto = async () => {
        if (!cameraRef.current) return

        try {
            const photo = await cameraRef.current.takePictureAsync({
                quality: 1,
            })

            if (!photo?.uri) return

            setCameraVisible(false)
            setPickedUri(photo.uri)
        } catch (error) {
            console.error("Failed to take photo:", error)
        }
    }

    const flipCamera = () => {
        setFacing((current) => (current === "back" ? "front" : "back"))
    }

    useEffect(() => {
        if (!manipulator || !pickedUri) return

        let cancelled = false

        const processImage = async () => {
            try {
                const rendered = await manipulator.renderAsync()

                if (cancelled) return

                const fileSize = (rendered as any).fileSize ?? 0

                let compress = 0.6

                if (fileSize > FIFTEEN_MB) {
                    compress = 0.3
                }

                const saved = await rendered.saveAsync({
                    compress,
                    format: SaveFormat.JPEG,
                })

                if (cancelled) return

                onPick(saved.uri, saved)
            } catch (error) {
                console.error("Failed to process image:", error)
            }
        }

        processImage()

        return () => {
            cancelled = true
        }
    }, [manipulator, pickedUri])

    const renderMenu = () => (
        <>
            {menuVisible && (
                <>
                    <Pressable onPress={closeMenu} style={styles.menuBackdrop} />

                    <Animated.View
                        style={[styles.menuWrapper, type === "recipe" && styles.recipeMenuWrapper, menuStyle]}
                    >
                        <LiquidGlassView key={theme} style={styles.menu} isInteractive>
                            <PressableScale onPress={openCamera} accessibilityRole="button" style={styles.menuItem}>
                                <View style={[styles.menuIcon, { backgroundColor: vars.secondaryBackgroundColor }]}>
                                    <Camera size={19} color={vars.textColor} strokeWidth={2.2} />
                                </View>

                                <Text style={[styles.menuText, { color: vars.textColor }]}>Take photo</Text>
                            </PressableScale>

                            <View style={[styles.menuDivider, { backgroundColor: vars.borderColor }]} />

                            <PressableScale
                                onPress={pickImageLibrary}
                                accessibilityRole="button"
                                style={styles.menuItem}
                            >
                                <View style={[styles.menuIcon, { backgroundColor: vars.secondaryBackgroundColor }]}>
                                    <ImagePlus size={19} color={vars.textColor} strokeWidth={2.2} />
                                </View>

                                <Text style={[styles.menuText, { color: vars.textColor }]}>Choose photo</Text>
                            </PressableScale>
                        </LiquidGlassView>
                    </Animated.View>
                </>
            )}
        </>
    )

    const renderCamera = () => (
        <Modal visible={cameraVisible} transparent animationType="slide" onRequestClose={() => setCameraVisible(false)}>
            <View style={styles.cameraOverlay}>
                <View style={styles.cameraCard}>
                    <CameraView
                        ref={cameraRef}
                        style={styles.cameraPreview}
                        facing={facing}
                        mode="picture"
                        animateShutter
                    />

                    {/* Controls over the live photo: plain black/white so they read on any scene. */}
                    <PressableScale
                        onPress={() => setCameraVisible(false)}
                        accessibilityRole="button"
                        accessibilityLabel="Close camera"
                        style={[styles.cameraControl, styles.cameraClose]}
                    >
                        <X size={20} color="#fff" strokeWidth={2.4} />
                    </PressableScale>

                    <PressableScale
                        onPress={flipCamera}
                        accessibilityRole="button"
                        accessibilityLabel="Flip camera"
                        style={[styles.cameraControl, styles.cameraFlip]}
                    >
                        <RotateCcw size={19} color="#fff" strokeWidth={2.4} />
                    </PressableScale>

                    <View style={styles.cameraBottom}>
                        <Pressable
                            onPress={takePhoto}
                            accessibilityRole="button"
                            accessibilityLabel="Take photo"
                            style={styles.shutterOuter}
                        >
                            <View style={styles.shutterInner} />
                        </Pressable>
                    </View>
                </View>
            </View>
        </Modal>
    )

    if (type === "list") {
        return (
            <View style={styles.listContainer}>
                <LiquidGlassView style={styles.listGlass} isInteractive>
                    <PressableScale
                        onPress={openMenu}
                        accessibilityRole="button"
                        accessibilityLabel="Add image"
                        style={styles.listButton}
                    >
                        <ImagePlus size={FAB_ICON_SIZE} color={vars.textColor} strokeWidth={2.2} />
                    </PressableScale>
                </LiquidGlassView>

                {renderMenu()}
                {renderCamera()}
            </View>
        )
    }

    return (
        <>
            <PressableScale
                onPress={openMenu}
                accessibilityRole="button"
                style={[styles.recipeButton, { backgroundColor: vars.secondaryBackgroundColor }]}
            >
                <ImagePlus size={17} color={vars.textColor} strokeWidth={2.2} />

                <Text style={[styles.recipeButtonText, { color: vars.textColor }]}>Add image</Text>
            </PressableScale>

            {renderMenu()}
            {renderCamera()}
        </>
    )
}

const styles = StyleSheet.create({
    listContainer: {
        width: FAB_SIZE,
        height: FAB_SIZE,
        position: "relative",
        zIndex: 100,
        overflow: "visible",
    },
    listGlass: {
        width: FAB_SIZE,
        height: FAB_SIZE,
        borderRadius: BORDER_RADIUS_FULL,
    },
    listButton: {
        width: "100%",
        height: "100%",
        alignItems: "center",
        justifyContent: "center",
    },
    menuWrapper: {
        position: "absolute",
        left: 0,
        bottom: 0,
        width: 250,
        transformOrigin: "bottom left",
        zIndex: 200,
    },
    recipeMenuWrapper: {
        left: 0,
        bottom: 0,
    },
    menu: {
        width: "100%",
        borderRadius: BORDER_RADIUS_L,
        borderCurve: "continuous",
        padding: SPACING.s,
    },
    menuItem: {
        height: 56,
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: SPACING.s,
        borderRadius: BORDER_RADIUS_M,
        borderCurve: "continuous",
    },
    menuDivider: {
        height: StyleSheet.hairlineWidth,
        marginLeft: SPACING.s + 40 + SPACING.m,
    },
    menuIcon: {
        width: 40,
        height: 40,
        borderRadius: 40 * 0.34,
        borderCurve: "continuous",
        alignItems: "center",
        justifyContent: "center",
        marginRight: SPACING.m,
    },
    menuText: {
        fontFamily: DISPLAY_FONT,
        fontSize: 17,
        fontWeight: "600",
    },
    recipeButton: {
        marginTop: SPACING.m,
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
    cameraOverlay: {
        flex: 1,
        justifyContent: "flex-end",
        paddingHorizontal: 5,
        paddingVertical: 5,
    },
    cameraCard: {
        width: "100%",
        height: "70%",
        minHeight: 380,
        backgroundColor: "#000",
        borderRadius: 48,
        borderCurve: "continuous",
        overflow: "hidden",
        position: "relative",
    },
    cameraPreview: {
        ...StyleSheet.absoluteFill,
    },
    cameraControl: {
        position: "absolute",
        top: 16,
        width: 44,
        height: 44,
        borderRadius: BORDER_RADIUS_FULL,
        backgroundColor: "rgba(0,0,0,0.45)",
        alignItems: "center",
        justifyContent: "center",
    },
    cameraClose: {
        left: 16,
    },
    cameraFlip: {
        right: 16,
    },
    cameraBottom: {
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 24,
        alignItems: "center",
        justifyContent: "center",
    },
    shutterOuter: {
        width: 68,
        height: 68,
        borderRadius: 34,
        borderWidth: 4,
        borderColor: "#fff",
        alignItems: "center",
        justifyContent: "center",
    },
    shutterInner: {
        width: 54,
        height: 54,
        borderRadius: 27,
        backgroundColor: "#fff",
    },
})
