import {
  findLayer,
  insertLayer,
  layerIndex,
  removeLayer,
  resizeCanvas,
  updateLayer,
  type Doc,
  type Layer,
  type LayerId,
  type LayerPatch,
} from "../model/document";
import { centeredTransform } from "../model/transform";
import type { Command } from "./history";

export function addLayerCommand(layer: Layer, index?: number, label = "Add layer"): Command {
  return {
    label,
    apply: (doc) => insertLayer(doc, layer, index),
    revert: (doc) => removeLayer(doc, layer.id),
  };
}

export function removeLayerCommand(id: LayerId, label = "Delete layer"): Command {
  let removed: { layer: Layer; index: number } | undefined;
  return {
    label,
    apply: (doc) => {
      const layer = findLayer(doc, id);
      if (!layer) throw new Error(`No layer ${id}`);
      removed = { layer, index: layerIndex(doc, id) };
      return removeLayer(doc, id);
    },
    revert: (doc) => {
      if (!removed) throw new Error("removeLayerCommand reverted before it was applied");
      return insertLayer(doc, removed.layer, removed.index);
    },
  };
}

/** Changes layer properties. The previous values are captured when the command is applied. */
export function updateLayerCommand(id: LayerId, patch: LayerPatch, label = "Change layer"): Command {
  let before: LayerPatch | undefined;
  return {
    label,
    apply: (doc) => {
      const layer = findLayer(doc, id);
      if (!layer) throw new Error(`No layer ${id}`);
      before = Object.fromEntries(Object.keys(patch).map((k) => [k, layer[k as keyof LayerPatch]])) as LayerPatch;
      return updateLayer(doc, id, patch);
    },
    revert: (doc) => {
      if (!before) throw new Error("updateLayerCommand reverted before it was applied");
      return updateLayer(doc, id, before);
    },
  };
}

/**
 * Places an imported image as a new top layer. If the document is still empty,
 * the canvas takes the image's size first. The layer is centred on the canvas.
 */
export function importImageCommand(layer: Omit<Layer, "transform">): Command {
  let previousSize: { width: number; height: number } | undefined;
  return {
    label: "Import image",
    introduces: [layer.imageId],
    apply: (doc) => {
      previousSize = { width: doc.width, height: doc.height };
      let next: Doc = doc;
      if (doc.layers.length === 0 && (doc.width === 0 || doc.height === 0)) {
        next = resizeCanvas(next, layer.width, layer.height);
      }
      return insertLayer(next, { ...layer, transform: centeredTransform(next.width, next.height) } as Layer);
    },
    revert: (doc) => {
      const next = removeLayer(doc, layer.id);
      if (!previousSize) return next;
      return { ...next, width: previousSize.width, height: previousSize.height };
    },
  };
}

/** Runs several commands as one undo step. */
export function compositeCommand(label: string, commands: readonly Command[]): Command {
  return {
    label,
    introduces: commands.flatMap((c) => c.introduces ?? []),
    apply: (doc) => commands.reduce((d, c) => c.apply(d), doc),
    revert: (doc) => commands.reduceRight((d, c) => c.revert(d), doc),
  };
}
