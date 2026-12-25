import { useMemo, useRef } from "react"
import {
    HostInstance,
    LayoutChangeEvent,
    NativeScrollEvent,
    NativeSyntheticEvent,
    ScrollViewInstance,
    TextInput,
} from "react-native"
import { SPACING } from "@/theme/tokens"

// While the keyboard opens, the footer moves a little every frame. A bigger
// step than this is a single jump, which the scroll has to smooth out itself.
const MAX_FRAME_STEP = 120

/**
 * Keeps the focused input of a form in view above the form's floating footer.
 * The sheet shrinks with the keyboard, so the footer rides up with it and
 * covers the end of the form; the scroll view's own keyboard handling only
 * clears the keyboard and leaves the input behind the footer.
 */
export default function useRevealInput() {
    const scrollRef = useRef<ScrollViewInstance>(null)
    const contentRef = useRef<HostInstance>(null)
    const scrollY = useRef(0)
    const footerY = useRef<number | null>(null)

    return useMemo(() => {
        const reveal = ({ animated = true, grown = false } = {}) => {
            const input = TextInput.State.currentlyFocusedInput()
            const visibleHeight = footerY.current
            if (!input || !contentRef.current || visibleHeight === null) return

            input.measureLayout(
                contentRef.current,
                (_x, top, _width, height) => {
                    const lowest = top + height + SPACING.xl - visibleHeight
                    const highest = Math.max(top - SPACING.s, 0)

                    let y = scrollY.current
                    if (lowest <= highest) y = Math.min(Math.max(y, lowest), highest)
                    // Too tall to fit: follow the end while it is being typed, else leave it.
                    else if (grown) y = Math.max(y, lowest)
                    if (Math.abs(y - scrollY.current) < 1) return

                    scrollRef.current?.scrollTo({ y, animated })
                    if (!animated) scrollY.current = y
                },
                // The focused input is not part of this form.
                () => {}
            )
        }

        return {
            scrollProps: {
                ref: scrollRef,
                scrollEventThrottle: 16,
                onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => {
                    scrollY.current = event.nativeEvent.contentOffset.y
                },
            },
            contentProps: {
                ref: contentRef,
                // Focus events bubble, so this hears every input in the form.
                // Wait a frame: a row that was just added still has to be laid out.
                onFocus: () => {
                    requestAnimationFrame(() => reveal())
                },
            },
            // The footer has to be a sibling of the scroll view, which starts at the top of their parent.
            footerProps: {
                onLayout: (event: LayoutChangeEvent) => {
                    const { y } = event.nativeEvent.layout
                    const step = Math.abs(y - (footerY.current ?? y))
                    footerY.current = y
                    if (step > 0) reveal({ animated: step > MAX_FRAME_STEP })
                },
            },
            /** For an input that grows while typing. */
            revealGrownInput: () => {
                requestAnimationFrame(() => reveal({ grown: true }))
            },
        }
    }, [])
}
