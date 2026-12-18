import type { SkeletonProps } from "primevue/skeleton";

export interface SkeletonCoreProps {
  shape?: SkeletonProps["shape"];
  size?: SkeletonProps["size"];
  width?: SkeletonProps["width"];
  height?: SkeletonProps["height"];
  borderRadius?: SkeletonProps["borderRadius"];
  animation?: SkeletonProps["animation"];
  dt?: SkeletonProps["dt"];
  pt?: SkeletonProps["pt"];
  ptOptions?: SkeletonProps["ptOptions"];
  unstyled?: SkeletonProps["unstyled"];
}
