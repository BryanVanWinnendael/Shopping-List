import { memo } from "react"
import RowsEditor from "@/features/recipes/components/form/editor/rowsEditor"
import { StepBadge } from "@/features/recipes/components/details/instructions"

type Props = {
    instructions: string[]
    onChange: (instructions: string[]) => void
    onGrow: () => void
}

const METRICS = { rowHeight: 52, leadingSize: 28, lineHeight: 23 }

const getText = (step: string) => step
const withText = (_step: string | null, text: string) => text
const isBlank = (step: string) => !step.trim()
const getPlaceholder = (index: number) => (index === 0 ? "What to do first" : "What comes next")
const renderLeading = (_step: string, index: number) => <StepBadge number={index + 1} />

/** Steps look the same here as on the recipe page. */
export default memo(function InstructionsEditor({ instructions, onChange, onGrow }: Props) {
    return (
        <RowsEditor
            label="Instructions"
            noun="step"
            hint="Tip: paste a whole recipe text and every line becomes a step."
            items={instructions}
            onChange={onChange}
            getText={getText}
            withText={withText}
            isBlank={isBlank}
            getPlaceholder={getPlaceholder}
            renderLeading={renderLeading}
            metrics={METRICS}
            onGrow={onGrow}
        />
    )
})
