"use client";

import { useState } from "react";
import { FlaskConical, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useLocalBoard } from "@/hooks/use-local-board";
import { setTablePresentation, useTablePresentation, type TablePresentation } from "../presentation";
import { applyScenario, refitTables, SCENARIOS, type ScenarioId } from "./scenarios";

/* NOTE(intent): prototype-only tools live in this one floating surface; removing it moves no product element. */

function Choice<T extends string>({ legend, value, options, onChange }: {
    legend: string; value: T; options: Array<{ value: T; label: string; hint: string }>; onChange: (value: T) => void;
}) {
    return <fieldset>
        <legend className="mb-1 text-xs font-medium text-muted-foreground">{legend}</legend>
        <div role="radiogroup" aria-label={legend} className="flex flex-col gap-1">
            {options.map(option => <Button key={option.value} type="button" role="radio" aria-checked={value === option.value}
                variant={value === option.value ? "boardActive" : "board"} className="h-auto min-h-10 flex-col items-start whitespace-normal px-2 py-1 text-left"
                onClick={() => onChange(option.value)}>
                <span>{option.label}</span><span className="text-xs font-normal text-muted-foreground">{option.hint}</span>
            </Button>)}
        </div>
    </fieldset>;
}

/** Floating prototype tools: scenario, variants, theme preview and reset. Rendered only in mockup builds. */
export function MockupLauncher() {
    const store = useLocalBoard();
    const presentation = useTablePresentation();
    const [scenario, setScenario] = useState<ScenarioId>("plan");
    if (process.env.NEXT_PUBLIC_MIRO_MOCKUP !== "1") return null;

    const change = (next: Partial<TablePresentation>) => {
        if (next.density && next.density !== presentation.density) refitTables(store, presentation.density, next.density);
        setTablePresentation(next);
    };
    const load = (id: ScenarioId) => { setScenario(id); applyScenario(store, id, presentation.density); };

    return <Popover>
        <PopoverTrigger asChild>
            <Button aria-label="Prototype tools" variant="board" size="icon"
                className="fixed right-4 top-36 z-30 border border-dashed border-neutral-400 bg-white shadow-md"><FlaskConical /></Button>
        </PopoverTrigger>
        <PopoverContent side="left" align="start" aria-label="Prototype tools" className="flex max-h-[70vh] w-64 flex-col gap-3 overflow-y-auto p-3 text-sm">
            <p className="rounded bg-muted px-2 py-1 text-xs"><strong>Prototype tools.</strong> Synthetic sample data in a throwaway database. Not part of the product.</p>
            <Choice legend="Scenario (replaces this board)" value={scenario} onChange={load}
                options={SCENARIOS.map(item => ({ value: item.id, label: item.label, hint: item.hint }))} />
            <Choice legend="Variant: entering a cell" value={presentation.cellEntry} onChange={cellEntry => change({ cellEntry })} options={[
                { value: "select-first", label: "A. Select, then edit", hint: "First click selects and drags the table; a click in a selected table edits the cell" },
                { value: "direct", label: "B. Edit at once", hint: "One click edits a cell; the table moves only by its tab" },
            ]} />
            <Choice legend="Variant: row height" value={presentation.density} onChange={density => change({ density })} options={[
                { value: "comfortable", label: "1. Comfortable (36)", hint: "Close to the 40 px controls of the app" },
                { value: "compact", label: "2. Compact (28)", hint: "More rows in the same space" },
            ]} />
            <Choice legend="Theme preview (table only)" value={presentation.theme} onChange={theme => change({ theme })} options={[
                { value: "light", label: "Light", hint: "The app as it is today" },
                { value: "dark", label: "Dark", hint: "The table on the existing dark tokens; the app itself has no dark theme yet" },
            ]} />
            <Button type="button" variant="outline" className="gap-2" onClick={() => load(scenario)}><RotateCcw className="h-4 w-4" />Reset scenario</Button>
        </PopoverContent>
    </Popover>;
}
