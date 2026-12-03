import { DirectoryPageSkeleton } from "@/features/arpms/components/page-skeletons"

export default function Loading() {
  return (
    <DirectoryPageSkeleton
      actionCount={0}
      filterBar
      filterControlCount={3}
      hasSearchButton
      columns={6}
      rows={10}
      hasDescription={false}
    />
  )
}
