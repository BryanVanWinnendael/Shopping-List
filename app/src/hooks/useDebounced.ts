import { useEffect, useState } from "react"

/** The value once it has stayed the same for a while, such as a search after the last letter. */
export function useDebounced<T>(value: T, delay: number) {
    const [settled, setSettled] = useState(value)

    useEffect(() => {
        const timer = setTimeout(() => setSettled(() => value), delay)
        return () => clearTimeout(timer)
    }, [value, delay])

    return settled
}
