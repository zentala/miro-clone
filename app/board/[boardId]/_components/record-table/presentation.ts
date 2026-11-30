"use client";

/**
 * How the table behaves and looks. The mockup switches these values to compare variants;
 * the delivered feature keeps one accepted value for each and drops the switch.
 */
import { useSyncExternalStore } from "react";
import type { TableDensity } from "./geometry";

export type BandControls = "always" | "hover";
export type TablePresentation = {
    /** `always`: handles and pluses always show in the frame band. `hover`: only while the pointer is over the table or it is selected. */
    bandControls: BandControls;
    density: TableDensity;
    theme: "light" | "dark";
};

const STORAGE_KEY = "miro-mockup-table-presentation-r2";
const DEFAULTS: TablePresentation = { bandControls: "hover", density: "comfortable", theme: "light" };

let current: TablePresentation = DEFAULTS;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
    if (loaded || typeof window === "undefined") return;
    loaded = true;
    try {
        current = { ...DEFAULTS, ...JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}") };
    } catch {
        current = DEFAULTS;
    }
}

export function getTablePresentation(): TablePresentation {
    load();
    return current;
}

export function setTablePresentation(change: Partial<TablePresentation>) {
    current = { ...getTablePresentation(), ...change };
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(current)); } catch { /* private mode */ }
    listeners.forEach(listener => listener());
}

function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
}

export function useTablePresentation(): TablePresentation {
    return useSyncExternalStore(subscribe, getTablePresentation, () => DEFAULTS);
}
