import type { TableDensity } from "./geometry";

type TablePresentation = {
    bandControls: "hover" | "always";
    density: TableDensity;
    theme: "light" | "dark";
};

export function useTablePresentation(): TablePresentation {
    return { bandControls: "hover", density: "comfortable", theme: "light" };
}
