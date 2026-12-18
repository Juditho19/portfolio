"use client";

import { useRef, type ReactNode } from "react";
import { Magnet } from "@/modules/motion";
import { useMotion } from "./motion";

const attract = (element: HTMLElement) => new Magnet(element);

/** Whatever is inside leans toward a nearby pointer. */
export function Magnetic({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null);
  useMotion(ref, attract);
  return <span ref={ref} style={{ display: "inline-flex" }}>{children}</span>;
}
