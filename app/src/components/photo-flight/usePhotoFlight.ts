import { useCallback, useEffect, useRef, useState } from "react"
import { TextStyle, ViewInstance } from "react-native"
import { ImageLoadEventData } from "expo-image"
import { create } from "zustand"
import { PHOTO_HEIGHT } from "@/theme/tokens"

/**
 * The photo and the title of a recipe card fly to their place on the page of
 * that recipe, and back again. PhotoFlight draws them on the way; the card and
 * the page hide their own meanwhile, and the page itself just fades.
 */

type Rect = { x: number; y: number; width: number; height: number }

type CardLook = {
    photo?: string | null
    title: string
    titleStyle: TextStyle
    /** Behind the photo: on the card and on the page. */
    colors: [card: string, page: string]
}

type Card = CardLook & {
    photoRect: Rect
    titleRect: Rect
    /** Width / height of the photo itself, once it was loaded. */
    aspect: number | null
}

type Source = {
    id: string
    /** How the card looks and where it is right now; null when it isn't there. */
    read: () => Card | null
}

export type Flight = {
    source: Source
    card: Card
    direction: "open" | "back"
    /** How far the page was scrolled when it was left. */
    scrolled: number
}

type FlightState = {
    flight: Flight | null
    /** The flying photo is on screen, so the real one can hide without a flash. */
    shown: boolean
}

// Scrolled further than this, there is little of the photo left to fly.
const MAX_SCROLLED = PHOTO_HEIGHT * 0.6

export const useFlightStore = create<FlightState>(() => ({ flight: null, shown: false }))

let enabled = false
let lastSource: Source | null = null

/** Off under Reduce Motion; the pages still fade. */
export const setFlightEnabled = (value: boolean) => {
    enabled = value
}

export const showFlight = () => useFlightStore.setState({ shown: true })
export const endFlight = () => useFlightStore.setState({ flight: null, shown: false })

function start(source: Source, direction: Flight["direction"], scrolled = 0) {
    const card = enabled ? source.read() : null
    if (!card) return endFlight()

    useFlightStore.setState(({ flight, shown }) => ({
        flight: { source, card, direction, scrolled },
        // Turning around halfway: it is on screen already.
        shown: shown && flight?.source.id === source.id,
    }))
}

const decode = (id: string) => {
    try {
        return decodeURIComponent(id)
    } catch {
        return id
    }
}

/** The card a page was opened from. The router may have decoded the url in its params. */
const findSource = (id?: string) => (lastSource && id && decode(lastSource.id) === decode(id) ? lastSource : null)

/**
 * How a recipe page opens. From a card the photo and the title fly and the
 * rest fades; from anywhere else it slides in like any page.
 */
export const recipePageOptions = (id?: string) =>
    findSource(id)
        ? ({
              animation: "fade",
              animationDuration: 280,
              // Swiping back fades along with the finger.
              animationMatchesGesture: true,
          } as const)
        : ({ animation: "default" } as const)

const toRect = (view: ViewInstance): Rect => {
    const { x, y, width, height } = view.getBoundingClientRect()
    return { x, y, width, height }
}

/** For a card. Put the refs on views around the photo and the title, and `onPress` on the link. */
export function useFlightSource(id: string, look: CardLook) {
    const photoRef = useRef<ViewInstance>(null)
    const titleRef = useRef<ViewInstance>(null)
    const aspect = useRef<number | null>(null)
    const lookRef = useRef(look)
    lookRef.current = look

    const hidden = useFlightStore(
        ({ flight, shown }) => flight?.source.id === id && (shown || flight.direction === "back")
    )

    const onPress = useCallback(() => {
        const read = () => {
            if (!photoRef.current || !titleRef.current) return null
            return {
                ...lookRef.current,
                aspect: aspect.current,
                photoRect: toRect(photoRef.current),
                titleRect: toRect(titleRef.current),
            }
        }
        lastSource = { id, read }
        start(lastSource, "open")
    }, [id])

    const onPhotoLoad = useCallback(({ source }: ImageLoadEventData) => {
        aspect.current = source.width && source.height ? source.width / source.height : null
    }, [])

    return { photoRef, titleRef, hidden, onPress, onPhotoLoad }
}

/** For the page. Everything works the same when it wasn't opened from a card. */
export function useFlightTarget(id?: string) {
    const [source] = useState(() => findSource(id))
    // What the card knows, to show until the recipe is loaded.
    const [preview] = useState(() => source?.read() ?? null)

    const hidden = useFlightStore(
        ({ flight, shown }) => !!source && flight?.source === source && (shown || flight.direction === "open")
    )

    // Heavy parts wait until the photo has landed, and then stay.
    const [arrived, setArrived] = useState(!hidden)
    if (!arrived && !hidden) setArrived(true)

    useEffect(
        () => () => {
            if (!source) return
            const { flight } = useFlightStore.getState()
            // Swiped away before the photo got here.
            if (flight?.source === source && flight.direction === "open") endFlight()
            if (lastSource === source) lastSource = null
        },
        [source]
    )

    /** Call right before going back. */
    const flyBack = useCallback(
        (scrolled: number) => {
            if (source && scrolled < MAX_SCROLLED) start(source, "back", Math.max(0, scrolled))
        },
        [source]
    )

    return { preview, hidden, arrived, flyBack }
}
