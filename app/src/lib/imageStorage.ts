import { File } from "expo-file-system"
import { ImagePickerAsset } from "expo-image-picker"
import { ErrorHandler, LONG_TIMEOUT_MS, request } from "@/lib/http"
import {
    DeleteImageRequest,
    DeleteImageResponse,
    DeleteStorageResponse,
    UploadImageResponse,
} from "@/types/generated/contracts/storage"

const LIST_IMAGES_PATH = "storage/list/images"
const RECIPE_IMAGES_PATH = "storage/recipes/images"

const uploadImage = (url: string, file: ImagePickerAsset, onError: string | ErrorHandler) => {
    const body = new FormData()
    // The types are those for the web, where a file is another thing.
    body.append("image", new File(file.uri) as unknown as Blob)

    return request<UploadImageResponse>({ url, method: "POST", body, timeout: LONG_TIMEOUT_MS }, onError)
}

// Quiet: a photo that stays behind on the server is nothing for the user.
const deleteImage = (url: string, body: DeleteImageRequest, onError?: ErrorHandler) =>
    request<DeleteImageResponse>({ url, method: "DELETE", body }, onError)

/** The photos of products on the list and of recipes. */
export const storageClient = {
    uploadListImage: (file: ImagePickerAsset, id: string, onError: ErrorHandler) =>
        uploadImage(`${LIST_IMAGES_PATH}/${id}`, file, onError),

    deleteListImage: (id: string, body: DeleteImageRequest, onError?: ErrorHandler) =>
        deleteImage(`${LIST_IMAGES_PATH}/${id}`, body, onError),

    uploadRecipeImage: (file: ImagePickerAsset, id: string, onError?: ErrorHandler) =>
        uploadImage(`${RECIPE_IMAGES_PATH}/${id}`, file, onError ?? "Couldn't upload the photo"),

    deleteRecipeImage: (id: string, body: DeleteImageRequest) => deleteImage(`${RECIPE_IMAGES_PATH}/${id}`, body),

    /** Deletes every photo of a recipe. */
    deleteRecipeStorage: (id: string) =>
        request<DeleteStorageResponse>(
            { url: `storage/recipes/${id}`, method: "DELETE" },
            "Couldn't delete the photos of the recipe"
        ),
}
