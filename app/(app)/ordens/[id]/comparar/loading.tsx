import { SkeletonCabecalho, SkeletonCards } from "@/components/ui/card";

export default function Loading() {
  return (
    <>
      <SkeletonCabecalho />
      <SkeletonCards quantidade={3} grade />
    </>
  );
}
