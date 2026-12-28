import { ImageManipulator, SaveFormat } from "expo-image-manipulator"
import type { ImagePickerAsset } from "expo-image-picker"

/** Sharp enough for a full screen, and small enough to upload with a bad connection. */
const MAX_SIDE = 1600

/** Saves the photo as a smaller JPEG. */
export async function compressImage(uri: string): Promise<ImagePickerAsset> {
    let image = await ImageManipulator.manipulate(uri).renderAsync()

    if (Math.max(image.width, image.height) > MAX_SIDE) {
        const size = image.width > image.height ? { width: MAX_SIDE } : { height: MAX_SIDE }
        image = await ImageManipulator.manipulate(image).resize(size).renderAsync()
    }
    return image.saveAsync({ compress: 0.7, format: SaveFormat.JPEG })
}
