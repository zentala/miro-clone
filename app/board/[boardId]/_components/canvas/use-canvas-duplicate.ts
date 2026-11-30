import { nanoid } from "nanoid";
import { useMutation } from "@/hooks/use-local-board";
import { useLocalBoard } from "@/hooks/use-local-board";
import { CanvasMode, CanvasState, LayerType } from "@/types/canvas";
import { LocalObject } from "@/store/use-board-store";
import { MAX_LAYERS } from "@/lib/document-version";

const CAPACITY_NOTICE = `This board is full: it can hold at most ${MAX_LAYERS} objects.`;

export function useCanvasDuplicate(setCanvasState: (state: CanvasState) => void) {
    const store = useLocalBoard();
    return useMutation(({ storage, self, setMyPresence }) => {
        const liveLayers = storage.get("layers");
        const liveLayerIds = storage.get("layerIds");
        const newLayerIds: string[] = [];
        const layersIdsToCopy = self.presence.selection;

        if (liveLayerIds.length + layersIdsToCopy.length > MAX_LAYERS) {
            store.refuse(CAPACITY_NOTICE);
            return;
        }
        if (layersIdsToCopy.length === 0) return;

        for (const layerId of layersIdsToCopy) {
            const newLayerId = nanoid();
            const layer = liveLayers.get(layerId);
            if (!layer) continue;
            let newLayer = layer.clone();
            if (newLayer.value.type === LayerType.RecordTable) {
                const table = storage.get("recordTables").get(newLayer.value.tableId);
                if (!table) continue;
                table.id = nanoid();
                storage.get("recordTables").push(table);
                newLayer = new LocalObject({ ...newLayer.value, tableId: table.id });
            }
            newLayer.set("x", newLayer.get("x") + 10);
            newLayer.set("y", newLayer.get("y") + 10);
            liveLayerIds.push(newLayerId);
            liveLayers.set(newLayerId, newLayer);
            newLayerIds.push(newLayerId);
        }

        setMyPresence({ selection: newLayerIds }, { addToHistory: true });
        setCanvasState({ mode: CanvasMode.None });
    }, []);
}
