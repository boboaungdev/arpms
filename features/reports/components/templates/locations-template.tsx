import type { ReportBundle } from "@/features/reports/types"
import { formatDisplayDate } from "@/lib/format/date"
import { formatMoneyFromGbp } from "@/lib/format/money"

export function LocationsTemplate({ bundle }: { bundle: ReportBundle }) {
  const { locationTree, businesses, currency, fxRates } = bundle
  const fmt = (minor: number) => formatMoneyFromGbp(minor, currency, fxRates)
  const perfByBizId = new Map(businesses.map((b) => [b.business.id, b]))

  return (
    <div className="space-y-4">
      <h3 className="border-b border-neutral-800 pb-1 text-xs font-bold uppercase tracking-wider">
        Premises Directory: Address → Building → Room Rent &amp; Utilization
      </h3>

      {locationTree.map(({ address, buildings }) => (
        <div key={address.id} className="a4-avoid-break border border-neutral-300">
          <div className="border-b border-neutral-300 bg-neutral-100 px-3 py-1.5">
            <div className="text-xs font-bold text-neutral-900">
              {address.label}
            </div>
            <div className="text-[10px] text-neutral-600">
              {address.street}, {address.city} {address.postcode}, {address.country}
            </div>
          </div>

          <table className="a4-table w-full border-collapse text-[10.5px]">
            <thead>
              <tr className="border-b border-neutral-200 bg-neutral-50 text-left text-[9.5px] uppercase text-neutral-500">
                <th className="px-2 py-1">Building</th>
                <th className="px-2 py-1">Room</th>
                <th className="px-2 py-1">Area</th>
                <th className="px-2 py-1">Assigned Business &amp; Open Date</th>
                <th className="px-2 py-1 text-right">Base Rent/mo</th>
                <th className="px-2 py-1 text-right">Period Logged Costs</th>
              </tr>
            </thead>
            <tbody>
              {buildings.flatMap(({ building, rooms }) =>
                rooms.map(({ room, occupantBusiness }) => {
                  const perf = occupantBusiness
                    ? perfByBizId.get(occupantBusiness.id)
                    : undefined
                  const rentAndUtil =
                    perf?.expenseBreakdown
                      .filter(
                        (e) =>
                          e.behaviorKey === "rent" ||
                          e.behaviorKey === "utilities"
                      )
                      .reduce((s, e) => s + e.totalMinorGbp, 0) ?? 0

                  return (
                    <tr
                      key={room.id}
                      className="border-b border-neutral-200 last:border-b-0"
                    >
                      <td className="px-2 py-1.5 font-mono">{building.code}</td>
                      <td className="px-2 py-1.5 font-medium">
                        {room.roomNumber} ({room.floor})
                      </td>
                      <td className="px-2 py-1.5 font-mono">{room.areaSqm} m²</td>
                      <td className="px-2 py-1.5">
                        {occupantBusiness ? (
                          <div>
                            <span className="font-semibold">
                              {occupantBusiness.code} · {occupantBusiness.name}
                            </span>
                            <div className="font-mono text-[9.5px] text-neutral-500">
                              Opened {formatDisplayDate(occupantBusiness.openDate)}
                            </div>
                          </div>
                        ) : (
                          <span className="italic text-neutral-500">
                            Vacant Room
                          </span>
                        )}
                      </td>
                      <td className="px-2 py-1.5 text-right font-mono tabular-nums">
                        {fmt(room.monthlyRentMinorGbp)}
                      </td>
                      <td className="px-2 py-1.5 text-right font-mono tabular-nums">
                        {occupantBusiness ? fmt(rentAndUtil) : "—"}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  )
}
