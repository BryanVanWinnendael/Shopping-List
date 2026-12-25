import { useEffect, useState } from "react"
import { SaveFormat, useImageManipulator } from "expo-image-manipulator"
import type { ImagePickerAsset } from "expo-image-picker"
import { showProblem } from "@/lib/toast"

const FIFTEEN_MB = 15 * 1024 * 1024

/** Saves the photo as a smaller JPEG and gives that to `onReady`. Returns the function that takes the photo. */
export function useCompressedImage(onReady: (uri: string, image: ImagePickerAsset) => void) {
    const [pickedUri, setPickedUri] = useState<string | null>(null)
    const manipulator = useImageManipulator(pickedUri ?? "")

    useEffect(() => {
        if (!manipulator || !pickedUri) return

        let cancelled = false

        const processImage = async () => {
            try {
                const rendered = await manipulator.renderAsync()

                if (cancelled) return

                const fileSize = (rendered as any).fileSize ?? 0

                const saved = await rendered.saveAsync({
                    compress: fileSize > FIFTEEN_MB ? 0.3 : 0.6,
                    format: SaveFormat.JPEG,
                })

                if (cancelled) return

                onReady(saved.uri, saved)
            } catch (error) {
                if (__DEV__) console.warn("Failed to process image:", error)
                if (!cancelled) showProblem("Couldn't use this photo", "Try another one.")
            }
        }

        processImage()

        return () => {
            cancelled = true
        }
    }, [manipulator, pickedUri])

    return setPickedUri
}
