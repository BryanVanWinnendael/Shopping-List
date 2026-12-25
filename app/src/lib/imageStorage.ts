import { ImagePickerAsset } from "expo-image-picker"
import { LONG_TIMEOUT_MS, request } from "@/lib/http"
import {
    DeleteImageRequest,
    DeleteImageResponse,
    DeleteStorageResponse,
    UploadImageResponse,
} from "@/types/generated/contracts/storage"

const LIST_IMAGES_PATH = "storage/list/images"
const RECIPE_IMAGES_PATH = "storage/recipes/images"

const uploadImage = (url: string, file: ImagePickerAsset) => {
    const body = new FormData()
    body.append("image", {
        uri: file.uri,
        name: file.fileName || "upload.jpg",
        type: file.mimeType || "image/jpeg",
    } as any)

    return request<UploadImageResponse>(
        { url, method: "POST", body, timeout: LONG_TIMEOUT_MS },
        "Couldn't upload the photo"
    )
}

// Quiet: a photo that stays behind on the server is nothing for the user.
const deleteImage = (url: string, body: DeleteImageRequest) =>
    request<DeleteImageResponse>({ url, method: "DELETE", body })

/** The photos of products on the list and of recipes. */
export const storageClient = {
    uploadListImage: (file: ImagePickerAsset, id: string) => uploadImage(`${LIST_IMAGES_PATH}/${id}`, file),

    deleteListImage: (id: string, body: DeleteImageRequest) => deleteImage(`${LIST_IMAGES_PATH}/${id}`, body),

    uploadRecipeImage: (file: ImagePickerAsset, id: string) => uploadImage(`${RECIPE_IMAGES_PATH}/${id}`, file),

    deleteRecipeImage: (id: string, body: DeleteImageRequest) => deleteImage(`${RECIPE_IMAGES_PATH}/${id}`, body),

    /** Deletes every photo of a recipe. */
    deleteRecipeStorage: (id: string) =>
        request<DeleteStorageResponse>(
            { url: `storage/recipes/${id}`, method: "DELETE" },
            "Couldn't delete the photos of the recipe"
        ),
}
