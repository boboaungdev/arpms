import { DirectoryPageSkeleton } from "@/features/arpms/components/page-skeletons"

export default function Loading() {
  return (
    <DirectoryPageSkeleton
      actionCount={1}
      kpiCols={3}
      columns={10}
      rows={10}
      hasDescription={false}
    />
  )
}
