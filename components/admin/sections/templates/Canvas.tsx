"use client";

import * as React from "react";
import { WidgetRenderer, type Device } from "./WidgetRenderer";
// Adjust this path to wherever CodeEditor.tsx lives in your project.
import {
  PREVIEW_VIEWPORT_HEIGHT,
  PreviewViewportContext,
} from "./CodeEditor";
import type { InvitationData } from "@/lib/elementor/invitation-data";

/* Exact device widths. Tablet and mobile never shrink below their real size;
   the parent area scrolls sideways instead, so the preview stays accurate. */
const DEVICE_WIDTH: Record<Device, string> = {
  desktop: "w-full max-w-[1200px]",
  tablet: "w-[768px] max-w-none shrink-0",
  mobile: "w-[375px] max-w-none shrink-0",
};

export function Canvas({
  elements,
  setSelectedElement,
  device,
  selectedId,
  data,
}: {
  elements: any[];
  setSelectedElement: any;
  device: string;
  /** Optional: id of the selected element, to highlight it. */
  selectedId?: string | null;
  /** Optional: invitation data passed to code blocks. */
  data?: InvitationData;
}) {
  const dev: Device =
    device === "tablet" || device === "mobile" ? device : "desktop";

  const viewportHeight =
    PREVIEW_VIEWPORT_HEIGHT[dev] ?? PREVIEW_VIEWPORT_HEIGHT.desktop;

  const isEmpty = elements.length === 0;

  return (
    <PreviewViewportContext.Provider value={viewportHeight}>
      <div
        data-device={dev}
        // "riwa-canvas" is required: CSS code blocks are scoped to it.
        className={`riwa-canvas mx-auto flex flex-col bg-white p-0 shadow-2xl transition-[width,max-width] duration-300 ease-in-out ${DEVICE_WIDTH[dev]} ${
          isEmpty ? "min-h-[800px]" : ""
        }`}
      >
        {isEmpty ? (
          <div className="m-4 flex flex-1 items-center justify-center rounded-xl border-2 border-dashed border-gray-200 py-32 text-gray-300">
            Drag and drop widgets here
          </div>
        ) : (
          elements.map((el) => {
            const isSelected = selectedId != null && selectedId === el.id;

            return (
              <div
                key={el.id}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedElement(el);
                }}
                // outline instead of border: it takes no space,
                // so blocks sit flush with zero gap and keep their exact width.
                className={`group relative m-0 cursor-pointer p-0 outline outline-2 -outline-offset-2 transition-[outline-color] ${
                  isSelected
                    ? "outline-orange-500"
                    : "outline-transparent hover:outline-orange-400"
                }`}
              >
                <WidgetRenderer
                  element={el}
                  device={dev}
                  editing={true}
                  data={data}
                />

                <div className="pointer-events-none absolute right-0 top-0 z-20 opacity-0 transition-opacity group-hover:opacity-100">
                  <button
                    type="button"
                    className="pointer-events-auto m-1 rounded-md bg-orange-500 px-2 py-1 text-xs text-white shadow-lg hover:bg-orange-600"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedElement(el);
                    }}
                  >
                    Edit
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </PreviewViewportContext.Provider>
  );
}