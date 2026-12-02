"use client";

import { ArrowLeftIcon, ArrowRightIcon } from "@/components/icons";

export function ArrowKeyHint() {
  return (
    <div className="arrow-hint">
      Use
      <div className="keycap-key">
        <ArrowLeftIcon size={14} weight="bold" />
      </div>
      <div className="keycap-key">
        <ArrowRightIcon size={14} weight="bold" />
      </div>
      keys
    </div>
  );
}
