"use client";

import { useSelectionBounds } from "@/hooks/use-selection-bounds";
import { useLocalBoard, useMutation, useSelf, useStorage } from "@/hooks/use-local-board";
import { Camera, Color, LayerType } from "@/types/canvas";
import type { FrameLayer } from "@/types/canvas";
import type { LocalObject } from "@/store/use-board-store";
import { memo, useEffect, useState } from "react";
import { ColorPicker } from "./color-picker";
import { useDeleteLayers } from "@/hooks/use-delete-layers";
import { Button } from "@/components/ui/button";
import { Hint } from "@/components/hint";
import { BringToFront, Copy, Lock, SendToBack, Trash2, Unlock } from "lucide-react";
import { BringToFrontIcon, SendToBackIcon } from "@/components/icon";
import { toggleObjectLocks } from "@/lib/object-locks";

interface SelectionToolsProps {
    camera: Camera;
    setLastUsedColor: (color: Color) => void;
    onDuplicate: () => void;
    lastUsedColor: Color;
}

export const SelectionTools = memo(
    ({ camera, setLastUsedColor, onDuplicate, lastUsedColor }: SelectionToolsProps) => {
        const selection = useSelf((me) => me.presence.selection);
        const store = useLocalBoard();
        const hasEffectiveLock = useStorage(root => selection.some(id => {
            for (let current: string | undefined = id; current !== undefined; current = root.layers.get(current)?.parentId) {
                if (root.layers.get(current)?.locked) return true;
            }
            return false;
        }));
        const allOwnLocked = useStorage(root => selection.length > 0 && selection.every(id => root.layers.get(id)?.locked === true));
        const selectedFrames = useStorage(root => selection.filter(id => root.layers.get(id)?.type === LayerType.Frame));
        const selectedParentId = useStorage(root => {
            const parents = selection.map(id => root.layers.get(id)?.parentId);
            if (!parents.length || parents.some(parentId => parentId !== parents[0])) return null;
            return parents[0] ?? "";
        });
        const frames = useStorage(root => root.layerIds.flatMap(id => {
            const layer = root.layers.get(id);
            return layer?.type === LayerType.Frame ? [{ id, name: layer.name, parentId: layer.parentId }] : [];
        }));
        const activeFrameId = selectedFrames.length === 1 ? selectedFrames[0] : null;
        const activeFrameName = useStorage(root => {
            const layer = activeFrameId ? root.layers.get(activeFrameId) : undefined;
            return layer?.type === LayerType.Frame ? layer.name : undefined;
        });
        const [frameNameDraft, setFrameNameDraft] = useState(activeFrameName ?? "");
        useEffect(() => setFrameNameDraft(activeFrameName ?? ""), [activeFrameId, activeFrameName]);
        const [viewportSize, setViewportSize] = useState({ width: 0, height: 0 });
        useEffect(() => {
            const updateViewport = () => setViewportSize({ width: window.innerWidth, height: window.innerHeight });
            updateViewport();
            window.addEventListener("resize", updateViewport);
            return () => window.removeEventListener("resize", updateViewport);
        }, []);
        const assignToFrame = useMutation(({ storage }, targetId: string) => {
            if (!selection.length) return;
            const target = targetId || undefined;
            if (targetId === "__mixed__") return;
            const layers = storage.get("layers");
            for (const id of selection) {
                if (id === target) continue;
                layers.get(id)?.set("parentId", target);
            }
        }, [selection]);
        const renameFrame = useMutation(({ storage }, name: string) => {
            const trimmedName = name.trim();
            if (!activeFrameId || !trimmedName) return;
            const layer = storage.get("layers").get(activeFrameId);
            if (layer?.get("type") === LayerType.Frame) {
                (layer as LocalObject<FrameLayer>).set("name", trimmedName);
            }
        }, [activeFrameId]);
        const commitFrameName = () => {
            if (frameNameDraft.trim()) renameFrame(frameNameDraft);
            else setFrameNameDraft(activeFrameName ?? "");
        };
        const containsImage = useStorage((root) =>
            selection.some(id => root.layers.get(id)?.type === LayerType.Image || root.layers.get(id)?.type === LayerType.RecordTable)
        );

        const moveToFront = useMutation(
            ({ storage }) => {
                const liveLayerIds = storage.get("layerIds");
                const indices: number[] = [];
                const arr = liveLayerIds.toImmutable();

                for (let i = 0; i < arr.length; i++) {
                    if (selection.includes(arr[i])) {
                        indices.push(i);
                    }
                }

                for (let i = indices.length - 1; i >= 0; i--) {
                    liveLayerIds.move(
                        indices[i],
                        arr.length - 1 - (indices.length - 1 - i)
                    );
                }
            },
            [selection]
        );

        const moveToBack = useMutation(
            ({ storage }) => {
                const liveLayerIds = storage.get("layerIds");
                const indices: number[] = [];
                const arr = liveLayerIds.toImmutable();

                for (let i = 0; i < arr.length; i++) {
                    if (selection.includes(arr[i])) {
                        indices.push(i);
                    }
                }

                for (let i = 0; i < indices.length; i++) {
                    liveLayerIds.move(indices[i], i);
                }
            },
            [selection]
        );

        const setFill = useMutation(
            ({ storage }, fill: Color) => {
                const liveLayers = storage.get("layers");
                setLastUsedColor(fill);
                if (!selection) {
                    return;
                }
                selection.forEach((id) => {
                    const layer = liveLayers.get(id);
                    if (layer?.get("type") !== LayerType.Image && layer?.get("type") !== LayerType.Frame && layer?.get("type") !== LayerType.RecordTable) layer?.set("fill", fill);
                });
            },
            [selection, setLastUsedColor]
        );

        const deleteLayers = useDeleteLayers();

        const selectionBounds = useSelectionBounds();

        if (!selectionBounds) {
            return null;
        }

        const x = (selectionBounds.width / 2 + selectionBounds.x) * camera.zoom + camera.x;
        const y = selectionBounds.y * camera.zoom + camera.y;
        const toolbarY = viewportSize.width > 0 && viewportSize.width <= 640
            ? viewportSize.height - 48
            : y;

        return (
            <div
                className="absolute p-3 rounded-xl bg-white shadow-sm border flex select-none"
                style={{
                    transform: `translate(
                    calc(${x}px - 50%),
                    calc(${toolbarY - 16}px - 100%)
                )`,
                }}
            >
                {!containsImage && <ColorPicker onChange={setFill} lastUsedColor={lastUsedColor} />}
                <Hint label={allOwnLocked ? "Unlock selected objects (Ctrl+Shift+L)" : "Lock selected objects (Ctrl+Shift+L)"}>
                    <Button aria-label={allOwnLocked ? "Unlock selected objects" : "Lock selected objects"}
                        variant="board" size="icon" onClick={() => toggleObjectLocks(store, selection)}>
                        {allOwnLocked ? <Unlock /> : <Lock />}
                    </Button>
                </Hint>
                {hasEffectiveLock && <span className="flex h-10 w-10 items-center justify-center text-neutral-500" aria-label="Selection contains locked objects" title="Selection contains locked objects"><Lock /></span>}
                {activeFrameId && <input aria-label="Frame name" className="h-10 w-32 border rounded px-2 text-sm"
                    value={frameNameDraft} onChange={event => setFrameNameDraft(event.target.value)}
                    onBlur={commitFrameName} onKeyDown={event => {
                        if (event.key === "Enter") {
                            event.preventDefault();
                            event.currentTarget.blur();
                        }
                    }} />}
                {frames.length > 0 && <select aria-label="Containing frame" className="h-10 max-w-40 border rounded px-2 text-sm"
                    value={selectedParentId ?? "__mixed__"} onChange={event => assignToFrame(event.currentTarget.value)}>
                    {selectedParentId === null && <option value="__mixed__" disabled>Multiple frames</option>}
                    <option value="">Board root</option>
                    {frames.filter(frame => !selection.includes(frame.id) && !selection.some(selectedId => {
                        let parentId: string | undefined = frame.parentId;
                        while (parentId) {
                            if (parentId === selectedId) return true;
                            parentId = frames.find(candidate => candidate.id === parentId)?.parentId;
                        }
                        return false;
                    })).map(frame => <option key={frame.id} value={frame.id}>{frame.name}</option>)}
                </select>}
                <div className="flex flex-col gap-y-0.5">
                    <Hint label="Bring to front">
                        <Button
                            onClick={moveToFront}
                            variant="board"
                            size="icon"
                        >
                            <BringToFrontIcon
                                color="black"
                                height={30}
                                width={30}
                            />
                        </Button>
                    </Hint>
                    <Hint label="Send to back" side="bottom">
                        <Button
                            onClick={moveToBack}
                            variant="board"
                            size="icon"
                        >
                            <SendToBackIcon
                                color="black"
                                height={30}
                                width={30}
                            />
                        </Button>
                    </Hint>
                </div>
                <div className="flex flex-col items-center pl-2 ml-2 border-l border-neutral-200">
                    <Hint label="Duplicate (ctrl + D)">
                        <Button
                            onClick={onDuplicate}
                            variant="board"
                            size="icon"
                        >
                            <Copy />
                        </Button>
                    </Hint>
                    <Hint label="Delete" side="bottom">
                        <Button
                            variant="boardDestructive"
                            size="icon"
                            onClick={deleteLayers}
                        >
                            <Trash2 />
                        </Button>
                    </Hint>
                </div>
            </div>
        );
    }
);

SelectionTools.displayName = "SelectionTools";
