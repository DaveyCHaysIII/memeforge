import type { Command, History } from "../commands/history";
import { compositeCommand, importImageCommand } from "../commands/layer-commands";
import type { ImageLayer } from "../model/document";
import { decodeImage, newId, type ImageStore } from "./images";

const IMAGE_EXT = /\.(png|jpe?g|gif|webp|bmp|avif|ico)$/i;

export function isImageFile(file: File): boolean {
  return file.type.startsWith("image/") || IMAGE_EXT.test(file.name);
}

export function layerNameFromFile(name: string): string {
  return name.replace(/\.[^.]+$/, "") || "Image";
}

export interface ImportResult {
  imported: number;
  failed: string[];
}

/**
 * Decodes the files and adds each as a layer, in order, as a single undo step.
 * The first image placed into an empty document sets the canvas size.
 */
export async function importFiles(
  files: readonly File[],
  history: History,
  images: ImageStore,
  maxSide: number,
): Promise<ImportResult> {
  const failed: string[] = [];
  const commands: Command[] = [];

  for (const file of files) {
    if (!isImageFile(file)) {
      failed.push(file.name);
      continue;
    }
    try {
      const bitmap = await decodeImage(file, maxSide);
      const layer: Omit<ImageLayer, "transform"> = {
        kind: "image",
        id: newId("layer"),
        name: layerNameFromFile(file.name),
        imageId: images.add(bitmap),
        width: bitmap.width,
        height: bitmap.height,
        visible: true,
        opacity: 1,
        blendMode: "normal",
      };
      commands.push(importImageCommand(layer));
    } catch {
      failed.push(file.name);
    }
  }

  if (commands.length === 1) history.execute(commands[0]!);
  else if (commands.length > 1) history.execute(compositeCommand(`Import ${commands.length} images`, commands));
  return { imported: commands.length, failed };
}
