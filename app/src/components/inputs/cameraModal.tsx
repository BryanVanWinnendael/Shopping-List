import { useRef, useState } from "react"
import { Modal, Pressable, StyleSheet, View } from "react-native"
import { type CameraType, CameraView } from "expo-camera"
import { RotateCcw, X } from "lucide-react-native"
import { PressableScale } from "pressto"
import { showProblem } from "@/lib/toast"
import { BORDER_RADIUS_FULL } from "@/theme/tokens"

type Props = {
    visible: boolean
    onClose: () => void
    onPhoto: (uri: string) => void
}

/** Takes one photo. Ask for the camera permission before opening it. */
export default function CameraModal({ visible, onClose, onPhoto }: Props) {
    const [facing, setFacing] = useState<CameraType>("back")
    const cameraRef = useRef<CameraView>(null)

    const takePhoto = async () => {
        if (!cameraRef.current) return

        try {
            const photo = await cameraRef.current.takePictureAsync({
                quality: 1,
            })

            if (!photo?.uri) return

            onClose()
            onPhoto(photo.uri)
        } catch (error) {
            if (__DEV__) console.warn("Failed to take photo:", error)
            // The toast would be behind the camera.
            onClose()
            showProblem("Couldn't take the photo", "Try again, or pick one from your library.")
        }
    }

    const flipCamera = () => {
        setFacing((current) => (current === "back" ? "front" : "back"))
    }

    return (
        <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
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
                        onPress={onClose}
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
}

const styles = StyleSheet.create({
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
