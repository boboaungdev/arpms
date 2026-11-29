"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { Plus, Trash2 } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  createCategoryAction,
  deleteCategoryAction,
} from "@/features/categories/actions"
import type { Category } from "@/lib/mock-db/types"

export function CategoryManager({ categories }: { categories: Category[] }) {
  const router = useRouter()
  const formRef = React.useRef<HTMLFormElement>(null)
  const [state, formAction, pending] = React.useActionState(
    async (
      prev: { ok: boolean; message?: string } | null,
      formData: FormData
    ) => {
      const res = await createCategoryAction(prev, formData)
      if (res?.ok) {
        formRef.current?.reset()
        router.refresh()
      }
      return res
    },
    null
  )
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null)
  const [deletingId, setDeletingId] = React.useState<string | null>(null)

  async function handleDelete(id: string) {
    setErrorMsg(null)
    setDeletingId(id)
    const res = await deleteCategoryAction(id)
    setDeletingId(null)
    if (!res.ok) {
      setErrorMsg(res.message ?? "Unable to delete category.")
      return
    }
    router.refresh()
  }

  const incomeCats = categories.filter((c) => c.entryKind === "income")
  const expenseCats = categories.filter((c) => c.entryKind === "expense")

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="border-b">
          <CardTitle>Add Custom Income or Expense Category</CardTitle>
          <CardDescription>
            Every outflow belongs under Expense (-), and every inflow belongs under Income
            (+). Add custom subcategories anytime in memory.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            ref={formRef}
            action={formAction}
            className="grid gap-3 sm:grid-cols-[150px_1fr_170px_auto] sm:items-end"
          >
            <div className="space-y-1.5">
              <Label htmlFor="cat-kind">Stream</Label>
              <select
                id="cat-kind"
                name="entryKind"
                defaultValue="expense"
                className="flex h-8 w-full border border-input bg-background px-2 text-xs"
              >
                <option value="expense">- Expense</option>
                <option value="income">+ Income</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cat-name">Category Name</Label>
              <Input
                id="cat-name"
                name="name"
                placeholder="e.g. Equipment Lease, Delivery Fees, Waste Disposal"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cat-behavior">Smart Input Behavior</Label>
              <select
                id="cat-behavior"
                name="behaviorKey"
                defaultValue="general"
                className="flex h-8 w-full border border-input bg-background px-2 text-xs"
              >
                <option value="general">Standard</option>
                <option value="salary">Staff Salary Fields</option>
                <option value="rent">Room Rent Pre-fill</option>
                <option value="utilities">Utilities</option>
                <option value="fire_insurance">Fire Insurance Policy</option>
                <option value="tax">Tax & Statutory</option>
                <option value="supplies">Supplies / Stock</option>
                <option value="maintenance">Maintenance</option>
                <option value="marketing">Marketing & Admin</option>
              </select>
            </div>
            <Button type="submit" disabled={pending}>
              <Plus className="size-3.5" />
              {pending ? "Adding..." : "Add Category"}
            </Button>
          </form>
          {state?.message ? (
            <p
              className={`mt-2 text-xs ${
                state.ok
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-destructive"
              }`}
            >
              {state.message}
            </p>
          ) : null}
          {errorMsg ? (
            <p className="mt-2 text-xs text-destructive">{errorMsg}</p>
          ) : null}
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="border-b">
            <CardTitle className="flex items-center justify-between">
              <span>Expense Categories (-)</span>
              <Badge variant="outline">{expenseCats.length}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-border px-0">
            {expenseCats.map((cat) => (
              <div
                key={cat.id}
                className="flex items-center justify-between px-4 py-2 text-xs"
              >
                <div>
                  <div className="font-medium">{cat.name}</div>
                  <div className="font-mono text-[11px] text-muted-foreground">
                    {cat.behaviorKey}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {cat.isSystem ? (
                    <Badge variant="secondary">Core</Badge>
                  ) : (
                    <Button
                      size="icon-xs"
                      variant="ghost"
                      disabled={deletingId === cat.id}
                      onClick={() => handleDelete(cat.id)}
                      title="Delete custom category"
                    >
                      <Trash2 className="size-3.5 text-destructive" />
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b">
            <CardTitle className="flex items-center justify-between">
              <span>Income Categories (+)</span>
              <Badge variant="outline">{incomeCats.length}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-border px-0">
            {incomeCats.map((cat) => (
              <div
                key={cat.id}
                className="flex items-center justify-between px-4 py-2 text-xs"
              >
                <div>
                  <div className="font-medium">{cat.name}</div>
                  <div className="font-mono text-[11px] text-muted-foreground">
                    {cat.slug}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {cat.isSystem ? (
                    <Badge variant="secondary">Core</Badge>
                  ) : (
                    <Button
                      size="icon-xs"
                      variant="ghost"
                      disabled={deletingId === cat.id}
                      onClick={() => handleDelete(cat.id)}
                      title="Delete custom category"
                    >
                      <Trash2 className="size-3.5 text-destructive" />
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
