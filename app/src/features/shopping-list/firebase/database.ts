import { ProductsDatabase } from "@/features/shopping-list/firebase/types"

// Only the one that is needed: the native SDK doesn't exist in Expo Go.
export const { database }: { database: ProductsDatabase } = __DEV__ ? require("./dev") : require("./native")
