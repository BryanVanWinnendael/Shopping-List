import { createContext, useContext } from "react"

/**
 * False on a screen that isn't shown and in a closed sheet. Those stay mounted, and what keeps moving there costs
 * battery and frames for nobody.
 */
export const VisibleContext = createContext(true)

export const useVisible = () => useContext(VisibleContext)
