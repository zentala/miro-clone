import type { ExtractionStatus, ProductFieldSource } from "./extraction";

export type Color = {
    r: number;
    g: number;
    b: number;
};

/** View state only, never saved: screen = world * zoom + (x, y). */
export type Camera = {
    x: number;
    y: number;
    zoom: number;
};

/** Relation and protection fields shared by every layer type (document schema v3). */
export type ObjectRelations = {
    /** Containing object; absent means the layer sits at the board root. */
    parentId?: string;
    /** Inactive pre-v5 parent; retained for compatibility and never containment. */
    legacyParentId?: string;
    /** The layer's own lock bit. Effective protection also inherits from every ancestor. */
    locked?: boolean;
};

/** Stored numeric values; append new types only, never renumber. */
export enum LayerType {
    Rectangle,
    Ellipse,
    Path,
    Text,
    Note,
    Image,
    ProductCard,
    Frame,
    RecordTable,
}

export type RectangleLayer = ObjectRelations & {
    type: LayerType.Rectangle;
    x: number;
    y: number;
    height: number;
    width: number;
    fill: Color;
    value?: string;
};

export type EllipseLayer = ObjectRelations & {
    type: LayerType.Ellipse;
    x: number;
    y: number;
    height: number;
    width: number;
    fill: Color;
    value?: string;
};

export type PathLayer = ObjectRelations & {
    type: LayerType.Path;
    x: number;
    y: number;
    height: number;
    width: number;
    fill: Color;
    points: number[][];
    value?: string;
};

export type TextLayer = ObjectRelations & {
    type: LayerType.Text;
    x: number;
    y: number;
    height: number;
    width: number;
    fill: Color;
    value?: string;
    /** Optional code-block display fields; absent on existing rich-text records. */
    codeBlock?: true;
    fontSize?: number;
    showLineNumbers?: boolean;
};

/** A source-code block reuses the validated text record shape for schema compatibility. */
export type CodeLayer = TextLayer & {
    codeBlock: true;
    fontSize: number;
    showLineNumbers: boolean;
};

export type NoteLayer = ObjectRelations & {
    type: LayerType.Note;
    x: number;
    y: number;
    height: number;
    width: number;
    fill: Color;
    value?: string;
};

/** A durable image object points to an original stored outside the board document. */
export type ImageLayer = ObjectRelations & {
    type: LayerType.Image;
    x: number;
    y: number;
    height: number;
    width: number;
    assetId: string;
    /** Optional compatibility keys keep existing generic LiveObject access typed. */
    fill?: Color;
    value?: string;
};

/** A local URL card; all image bytes remain in the existing durable asset store. */
export type ProductCardLayer = ObjectRelations & {
    type: LayerType.ProductCard;
    x: number;
    y: number;
    width: number;
    height: number;
    /** Exact HTTP(S) URL that was pasted or explicitly saved as the source. */
    sourceUrl: string;
    /** Optional product-specific URL captured independently of the source page. */
    variantUrl?: string;
    title?: string;
    /** Current local preview asset. The server validates this through the shared asset reference path. */
    assetId?: string;
    /** Optional compatibility keys keep existing generic LiveObject access typed. */
    fill?: Color;
    value?: string;
    titleSource?: ProductFieldSource;
    imageSource?: ProductFieldSource;
    extractionStatus: ExtractionStatus;
    extractionMessage?: string;
};

/** Persistent named containment surface; children retain absolute board geometry. */
export type FrameLayer = ObjectRelations & {
    type: LayerType.Frame;
    x: number;
    y: number;
    width: number;
    height: number;
    name: string;
    /** Kept optional for shared editor accessors; frame fill is fixed by the UI. */
    fill?: Color;
    value?: string;
};

export type RecordTableLayer = ObjectRelations & {
    type: LayerType.RecordTable;
    x: number; y: number; width: number; height: number;
    tableId: string;
    fill?: Color;
    value?: string;
};

export type Point = {
    x: number;
    y: number;
};

export type XYWH = {
    x: number;
    y: number;
    width: number;
    height: number;
};

export enum Side {
    Top = 1,
    Bottom = 2,
    Left = 4,
    Right = 8,
}

export type CanvasState =
    | {
          mode: CanvasMode.None;
      }
    | {
          mode: CanvasMode.SelectionNet;
          origin: Point;
          current?: Point;
      }
    | {
          mode: CanvasMode.Translating;
          current: Point;
      }
    | {
          mode: CanvasMode.Inserting;
          layerType:
              | LayerType.Ellipse
              | LayerType.Rectangle
              | LayerType.Text
              | LayerType.Note;
          codeBlock?: true;
      }
    | {
          mode: CanvasMode.Pencil;
      }
    | {
          mode: CanvasMode.Pressing;
          origin: Point;
      }
    | {
          mode: CanvasMode.Resizing;
          initialBounds: XYWH;
          corner: Side;
      };

export enum CanvasMode {
    None,
    SelectionNet,
    Translating,
    Inserting,
    Pencil,
    Pressing,
    Resizing,
}

export type Layer =
    | RectangleLayer
    | EllipseLayer
    | PathLayer
    | TextLayer
    | NoteLayer
    | ImageLayer
    | ProductCardLayer
    | FrameLayer
    | RecordTableLayer;
