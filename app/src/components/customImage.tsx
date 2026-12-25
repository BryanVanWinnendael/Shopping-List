import { Modal, StyleProp, StyleSheet, View } from "react-native"
import { Image, ImageStyle } from "expo-image"
import { PressableScale } from "pressto"
import { GestureDetector } from "react-native-gesture-handler"
import Animated from "react-native-reanimated"
import { useImageViewer } from "@/components/useImageViewer"

type Props = {
    url: string
    height?: number
    width?: number
    style?: StyleProp<ImageStyle>
}

/** A photo that opens full screen on tap. */
export default function CustomImage({ url, height, width, style }: Props) {
    const { visible, open, close, gesture, backdropStyle, imageStyle } = useImageViewer()

    return (
        <>
            <PressableScale onPress={open} style={style}>
                <Image
                    source={url}
                    style={[
                        {
                            height,
                            width,
                        },
                        style,
                    ]}
                    placeholder={url.replace("large-", "small-")}
                    placeholderContentFit="cover"
                    contentFit="cover"
                    cachePolicy="memory-disk"
                    transition={250}
                />
            </PressableScale>

            <Modal transparent visible={visible} animationType="none" statusBarTranslucent onRequestClose={close}>
                <GestureDetector gesture={gesture}>
                    <Animated.View style={[styles.backdrop, backdropStyle]}>
                        <View style={styles.centerContainer}>
                            <Animated.View style={[styles.imageWrapper, imageStyle]}>
                                <Image
                                    source={url}
                                    style={styles.modalImage}
                                    placeholder={url.replace("large-", "small-")}
                                    placeholderContentFit="contain"
                                    contentFit="contain"
                                    transition={250}
                                />
                            </Animated.View>
                        </View>
                    </Animated.View>
                </GestureDetector>
            </Modal>
        </>
    )
}

const styles = StyleSheet.create({
    backdrop: {
        flex: 1,
        backgroundColor: "rgba(0, 0, 0, 0.96)",
    },
    centerContainer: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        paddingHorizontal: 24,
        paddingVertical: 60,
    },
    imageWrapper: {
        width: "100%",
        height: "80%",
        justifyContent: "center",
        alignItems: "center",
    },
    modalImage: {
        width: "100%",
        height: "100%",
    },
})
