import { CategoryManager } from "@/features/categories/components/category-manager"
import { listCategories } from "@/features/categories/repository"
import { FxSettingsForm } from "@/features/currency/components/fx-settings-form"
import { getCurrencyContext } from "@/features/currency/repository"

export default async function SettingsPage() {
  const [currencyCtx, categories] = await Promise.all([
    getCurrencyContext(),
    listCategories(),
  ])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-lg font-semibold tracking-tight">
          FX Rates, Categories &amp; Mock Store Settings
        </h1>
        <p className="text-xs text-muted-foreground">
          Configure GBP → USD/THB/EUR exchange rates, manage Income (+) and Expense
          (-) categories, or reset the in-memory mock database.
        </p>
      </div>

      <FxSettingsForm fxRates={currencyCtx.fxRates} />

      <CategoryManager categories={categories} />
    </div>
  )
}
