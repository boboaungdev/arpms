import type { MockDatabaseState } from "./types"

export function createSeedDatabase(): MockDatabaseState {
  return {
    fxRates: {
      GBP: 1,
      USD: 1.27,
      THB: 43.8,
      EUR: 1.17,
    },
    lastMutatedAt: "2026-11-29T00:00:00.000Z",
    addresses: [
      {
        id: "addr-1",
        label: "Bishopsgate Commercial Hub",
        street: "245 Bishopsgate",
        city: "London",
        postcode: "EC2M 4AA",
        country: "United Kingdom",
      },
      {
        id: "addr-2",
        label: "Camden Canal Quarter",
        street: "88 Chalk Farm Road",
        city: "London",
        postcode: "NW1 8QH",
        country: "United Kingdom",
      },
      {
        id: "addr-3",
        label: "King Street North Annex",
        street: "14 King Street",
        city: "Manchester",
        postcode: "M2 6AG",
        country: "United Kingdom",
      },
    ],
    buildings: [
      {
        id: "bld-1",
        addressId: "addr-1",
        name: "Building A — Heritage Wing",
        code: "BLD-A",
        floors: 3,
      },
      {
        id: "bld-2",
        addressId: "addr-2",
        name: "Building B — Canal House",
        code: "BLD-B",
        floors: 2,
      },
      {
        id: "bld-3",
        addressId: "addr-3",
        name: "Building C — Annex West",
        code: "BLD-C",
        floors: 2,
      },
    ],
    rooms: [
      {
        id: "room-1",
        buildingId: "bld-1",
        roomNumber: "Room 1",
        floor: "Ground Floor",
        areaSqm: 78,
        monthlyRentMinorGbp: 240000,
      },
      {
        id: "room-2",
        buildingId: "bld-1",
        roomNumber: "Room 2",
        floor: "1st Floor",
        areaSqm: 64,
        monthlyRentMinorGbp: 195000,
      },
      {
        id: "room-3",
        buildingId: "bld-1",
        roomNumber: "Room 3 (Spare)",
        floor: "2nd Floor",
        areaSqm: 58,
        monthlyRentMinorGbp: 175000,
      },
      {
        id: "room-4",
        buildingId: "bld-2",
        roomNumber: "Room 1",
        floor: "Ground Floor",
        areaSqm: 110,
        monthlyRentMinorGbp: 310000,
      },
      {
        id: "room-5",
        buildingId: "bld-2",
        roomNumber: "Room 2",
        floor: "1st Floor",
        areaSqm: 52,
        monthlyRentMinorGbp: 165000,
      },
      {
        id: "room-6",
        buildingId: "bld-3",
        roomNumber: "Room 1",
        floor: "Suite 1",
        areaSqm: 90,
        monthlyRentMinorGbp: 220000,
      },
    ],
    businesses: [
      {
        id: "biz-1",
        roomId: "room-1",
        code: "BIZ-01",
        name: "Bishopsgate Espresso & Bakery",
        category: "Cafe & Artisan Food",
        openDate: "2024-03-15",
        status: "active",
        baseCurrency: "GBP",
        taxRateBps: 2000,
        managerName: "Clara Bennett",
        description:
          "Specialty coffee bar and morning bakehouse serving City commuters.",
      },
      {
        id: "biz-2",
        roomId: "room-2",
        code: "BIZ-02",
        name: "Meridian Print & Design Studio",
        category: "Commercial Print & Design",
        openDate: "2024-09-01",
        status: "active",
        baseCurrency: "GBP",
        taxRateBps: 2000,
        managerName: "Oliver Hayes",
        description:
          "Same-day architectural print, signage, and packaging prototyping.",
      },
      {
        id: "biz-3",
        roomId: "room-4",
        code: "BIZ-03",
        name: "Camden Urban Market & Deli",
        category: "Specialty Retail & Deli",
        openDate: "2025-01-10",
        status: "active",
        baseCurrency: "GBP",
        taxRateBps: 2000,
        managerName: "Maya Patel",
        description:
          "Curated pantry goods, chilled provisions, and evening takeaway counter.",
      },
      {
        id: "biz-4",
        roomId: "room-5",
        code: "BIZ-04",
        name: "Northgate Wellness & Grooming",
        category: "Personal Care Studio",
        openDate: "2025-06-01",
        status: "active",
        baseCurrency: "GBP",
        taxRateBps: 2000,
        managerName: "Liam Brooks",
        description:
          "Appointment-only barbering, skincare, and grooming lounge.",
      },
      {
        id: "biz-5",
        roomId: "room-6",
        code: "BIZ-05",
        name: "King Street Tech Repair & Hub",
        category: "Electronics & IT Service",
        openDate: "2026-02-01",
        status: "active",
        baseCurrency: "GBP",
        taxRateBps: 2000,
        managerName: "Hannah Reid",
        description:
          "Express laptop/mobile hardware repair and small-business IT desk.",
      },
    ],
    categories: [
      // Income categories (+)
      {
        id: "cat-inc-sales",
        entryKind: "income",
        slug: "daily-sales",
        name: "Daily Sales / POS",
        isSystem: true,
        behaviorKey: "general",
      },
      {
        id: "cat-inc-invoices",
        entryKind: "income",
        slug: "service-invoices",
        name: "Service Fees & Invoices",
        isSystem: true,
        behaviorKey: "general",
      },
      {
        id: "cat-inc-commission",
        entryKind: "income",
        slug: "commission",
        name: "Commission & Rebates",
        isSystem: true,
        behaviorKey: "general",
      },
      {
        id: "cat-inc-other",
        entryKind: "income",
        slug: "other-income",
        name: "Other Income",
        isSystem: false,
        behaviorKey: "general",
      },
      // Expense categories (-)
      {
        id: "cat-exp-salary",
        entryKind: "expense",
        slug: "staff-salary",
        name: "Staff Salary & Payroll",
        isSystem: true,
        behaviorKey: "salary",
      },
      {
        id: "cat-exp-rent",
        entryKind: "expense",
        slug: "room-rent",
        name: "Room Rent & Lease",
        isSystem: true,
        behaviorKey: "rent",
      },
      {
        id: "cat-exp-utilities",
        entryKind: "expense",
        slug: "utilities",
        name: "Utilities (Power / Water / Net)",
        isSystem: true,
        behaviorKey: "utilities",
      },
      {
        id: "cat-exp-tax",
        entryKind: "expense",
        slug: "tax-statutory",
        name: "Tax & Statutory Filings",
        isSystem: true,
        behaviorKey: "tax",
      },
      {
        id: "cat-exp-fire",
        entryKind: "expense",
        slug: "fire-insurance",
        name: "Fire Insurance & Permits",
        isSystem: true,
        behaviorKey: "fire_insurance",
      },
      {
        id: "cat-exp-supplies",
        entryKind: "expense",
        slug: "supplies",
        name: "Supplies & Inventory",
        isSystem: true,
        behaviorKey: "supplies",
      },
      {
        id: "cat-exp-maintenance",
        entryKind: "expense",
        slug: "maintenance",
        name: "Maintenance & Repairs",
        isSystem: true,
        behaviorKey: "maintenance",
      },
      {
        id: "cat-exp-marketing",
        entryKind: "expense",
        slug: "marketing",
        name: "Marketing & Admin",
        isSystem: true,
        behaviorKey: "marketing",
      },
      {
        id: "cat-exp-other",
        entryKind: "expense",
        slug: "other-expense",
        name: "Other Expense",
        isSystem: false,
        behaviorKey: "general",
      },
      // Note categories (0)
      {
        id: "cat-note-ops",
        entryKind: "note",
        slug: "operational-note",
        name: "Operational Log & Notes",
        isSystem: true,
        behaviorKey: "general",
      },
    ],
    staffMembers: [
      {
        id: "stf-1",
        businessId: "biz-1",
        fullName: "Clara Bennett",
        role: "Store Manager",
        monthlyBaseMinorGbp: 275000,
        startDate: "2024-03-15",
        active: true,
      },
      {
        id: "stf-2",
        businessId: "biz-1",
        fullName: "Mateo Silva",
        role: "Head Barista",
        monthlyBaseMinorGbp: 215000,
        startDate: "2024-05-01",
        active: true,
      },
      {
        id: "stf-3",
        businessId: "biz-2",
        fullName: "Oliver Hayes",
        role: "Production Lead",
        monthlyBaseMinorGbp: 290000,
        startDate: "2024-09-01",
        active: true,
      },
      {
        id: "stf-4",
        businessId: "biz-2",
        fullName: "Chloe Turner",
        role: "Pre-Press Designer",
        monthlyBaseMinorGbp: 235000,
        startDate: "2025-02-15",
        active: true,
      },
      {
        id: "stf-5",
        businessId: "biz-3",
        fullName: "Maya Patel",
        role: "Deli Manager",
        monthlyBaseMinorGbp: 285000,
        startDate: "2025-01-10",
        active: true,
      },
      {
        id: "stf-6",
        businessId: "biz-3",
        fullName: "Daniel Carter",
        role: "Counter Associate",
        monthlyBaseMinorGbp: 198000,
        startDate: "2025-03-01",
        active: true,
      },
      {
        id: "stf-7",
        businessId: "biz-4",
        fullName: "Liam Brooks",
        role: "Senior Stylist",
        monthlyBaseMinorGbp: 250000,
        startDate: "2025-06-01",
        active: true,
      },
      {
        id: "stf-8",
        businessId: "biz-4",
        fullName: "Nadia Khan",
        role: "Skin Specialist",
        monthlyBaseMinorGbp: 210000,
        startDate: "2025-07-15",
        active: true,
      },
      {
        id: "stf-9",
        businessId: "biz-5",
        fullName: "Hannah Reid",
        role: "Lead Technician",
        monthlyBaseMinorGbp: 268000,
        startDate: "2026-02-01",
        active: true,
      },
      {
        id: "stf-10",
        businessId: "biz-5",
        fullName: "Samir Roy",
        role: "IT Support Engineer",
        monthlyBaseMinorGbp: 215000,
        startDate: "2026-04-01",
        active: true,
      },
    ],
    insurancePolicies: [
      {
        id: "pol-1",
        businessId: "biz-1",
        roomId: "room-1",
        policyType: "fire_insurance",
        title: "Commercial Kitchen & Fire Insurance",
        providerName: "Gov Fire & Commercial Shield",
        policyNumber: "FIR-2026-BG01",
        startDate: "2026-01-01",
        expiryDate: "2026-12-31",
        premiumMinorGbp: 84000,
        coverageMinorGbp: 50000000,
        notes: "Covers espresso boilers, ovens, and Room 1 tenant fixtures.",
      },
      {
        id: "pol-2",
        businessId: "biz-2",
        roomId: "room-2",
        policyType: "fire_insurance",
        title: "Print Press & Paper Stock Fire Cover",
        providerName: "Gov Fire & Commercial Shield",
        policyNumber: "FIR-2026-BG02",
        startDate: "2025-12-15",
        expiryDate: "2026-12-14",
        premiumMinorGbp: 69000,
        coverageMinorGbp: 35000000,
        notes: "Due for annual renewal in 15 days — inspector booked.",
      },
      {
        id: "pol-3",
        businessId: "biz-3",
        roomId: "room-4",
        policyType: "fire_insurance",
        title: "Retail Cold-Chain & Fire Certificate",
        providerName: "Camden Municipal Fire Cover",
        policyNumber: "FIR-2026-CM01",
        startDate: "2026-03-01",
        expiryDate: "2027-02-28",
        premiumMinorGbp: 96000,
        coverageMinorGbp: 65000000,
        notes: "Includes electrical cold-room suppression system check.",
      },
      {
        id: "pol-4",
        businessId: "biz-4",
        roomId: "room-5",
        policyType: "gov_permit",
        title: "Council Premises & Fire Safety Permit",
        providerName: "Camden Borough Licensing",
        policyNumber: "GOV-2026-NW44",
        startDate: "2026-06-01",
        expiryDate: "2027-05-31",
        premiumMinorGbp: 42000,
        coverageMinorGbp: 20000000,
        notes: "Annual hygiene + fire exit certificate for Room 2.",
      },
      {
        id: "pol-5",
        businessId: "biz-5",
        roomId: "room-6",
        policyType: "fire_insurance",
        title: "Lithium Battery & Workshop Fire Policy",
        providerName: "Manchester Commercial Fire Mutual",
        policyNumber: "FIR-2026-MCR5",
        startDate: "2026-02-01",
        expiryDate: "2027-01-31",
        premiumMinorGbp: 78000,
        coverageMinorGbp: 40000000,
        notes: "Includes ESD workbench fireproof cabinet endorsement.",
      },
    ],
    ledgerEntries: buildMonthlySeedEntries(),
  }
}

function buildMonthlySeedEntries(): MockDatabaseState["ledgerEntries"] {
  const entries: MockDatabaseState["ledgerEntries"] = []
  let seq = 1
  const nextId = () => `led-${String(seq++).padStart(4, "0")}`

  const profiles = [
    {
      bizId: "biz-1",
      rent: 240000,
      baseSales: 1420000,
      invoice: 210000,
      salaries: [
        { name: "Clara Bennett", role: "Store Manager", amount: 275000 },
        { name: "Mateo Silva", role: "Head Barista", amount: 215000 },
      ],
      utilities: 48500,
      supplies: 315000,
      tax: 112000,
      marketing: 42000,
      maintenance: 24000,
      fireMonth: "2026-10",
      fireAmount: 84000,
      firePolicy: "FIR-2026-BG01",
      fireProvider: "Gov Fire & Commercial Shield",
      fireExpiry: "2026-12-31",
      noteSample:
        "Strong morning commuter footfall; pastry display fridge serviced.",
    },
    {
      bizId: "biz-2",
      rent: 195000,
      baseSales: 580000,
      invoice: 890000,
      salaries: [
        { name: "Oliver Hayes", role: "Production Lead", amount: 290000 },
        { name: "Chloe Turner", role: "Pre-Press Designer", amount: 235000 },
      ],
      utilities: 39000,
      supplies: 260000,
      tax: 98000,
      marketing: 51000,
      maintenance: 31000,
      fireMonth: "2026-11",
      fireAmount: 69000,
      firePolicy: "FIR-2026-BG02",
      fireProvider: "Gov Fire & Commercial Shield",
      fireExpiry: "2026-12-14",
      noteSample:
        "Completed 4 commercial signage contracts for Bishopsgate tenants.",
    },
    {
      bizId: "biz-3",
      rent: 310000,
      baseSales: 1890000,
      invoice: 245000,
      salaries: [
        { name: "Maya Patel", role: "Deli Manager", amount: 285000 },
        { name: "Daniel Carter", role: "Counter Associate", amount: 198000 },
      ],
      utilities: 67000,
      supplies: 590000,
      tax: 148000,
      marketing: 58000,
      maintenance: 35000,
      fireMonth: "2026-09",
      fireAmount: 96000,
      firePolicy: "FIR-2026-CM01",
      fireProvider: "Camden Municipal Fire Cover",
      fireExpiry: "2027-02-28",
      noteSample:
        "Weekend canal market surge; added artisan cheese chiller line.",
    },
    {
      bizId: "biz-4",
      rent: 165000,
      baseSales: 960000,
      invoice: 140000,
      salaries: [
        { name: "Liam Brooks", role: "Senior Stylist", amount: 250000 },
        { name: "Nadia Khan", role: "Skin Specialist", amount: 210000 },
      ],
      utilities: 29500,
      supplies: 145000,
      tax: 74000,
      marketing: 49000,
      maintenance: 15000,
      fireMonth: "2026-10",
      fireAmount: 42000,
      firePolicy: "GOV-2026-NW44",
      fireProvider: "Camden Borough Licensing",
      fireExpiry: "2027-05-31",
      noteSample:
        "92% booking occupancy; annual safety inspection passed without remarks.",
    },
    {
      bizId: "biz-5",
      rent: 220000,
      baseSales: 710000,
      invoice: 640000,
      salaries: [
        { name: "Hannah Reid", role: "Lead Technician", amount: 268000 },
        { name: "Samir Roy", role: "IT Support Engineer", amount: 215000 },
      ],
      utilities: 36000,
      supplies: 285000,
      tax: 86000,
      marketing: 44000,
      maintenance: 19500,
      fireMonth: "2026-11",
      fireAmount: 78000,
      firePolicy: "FIR-2026-MCR5",
      fireProvider: "Manchester Commercial Fire Mutual",
      fireExpiry: "2027-01-31",
      noteSample:
        "Signed 3 recurring SME IT retainers in King Street district.",
    },
  ]

  // Generate clean monthly history from 2026-07 through 2026-11 (plus Q1/Q2 milestones)
  const months = [
    { ym: "2026-03", factor: 0.91 },
    { ym: "2026-06", factor: 0.96 },
    { ym: "2026-09", factor: 0.98 },
    { ym: "2026-10", factor: 1.03 },
    { ym: "2026-11", factor: 1.06 },
  ]

  for (const month of months) {
    for (const p of profiles) {
      const createdAt = `${month.ym}-28T17:00:00.000Z`

      // Split monthly sales into mid-month and end-of-month dated entries
      const salesFirstHalf = Math.round(p.baseSales * month.factor * 0.52)
      const salesSecondHalf = Math.round(p.baseSales * month.factor * 0.48)
      const invoiceAmt = Math.round(p.invoice * month.factor)

      entries.push({
        id: nextId(),
        businessId: p.bizId,
        entryDate: `${month.ym}-14`,
        entryKind: "income",
        categoryId: "cat-inc-sales",
        title: "Mid-Month Counter & POS Sales",
        amountMinorGbp: salesFirstHalf,
        noteText: "Reconciled card terminal & cash register batch.",
        metadata: {
          paymentMethod: "card",
          referenceNo: `POS-${month.ym.replace("-", "")}-A`,
          vendorOrSource: "Walk-in & Card Terminal",
        },
        createdAt,
      })

      entries.push({
        id: nextId(),
        businessId: p.bizId,
        entryDate: `${month.ym}-27`,
        entryKind: "income",
        categoryId: "cat-inc-sales",
        title: "Closing Period Counter & POS Sales",
        amountMinorGbp: salesSecondHalf,
        noteText: "Second-half monthly takings verified.",
        metadata: {
          paymentMethod: "card",
          referenceNo: `POS-${month.ym.replace("-", "")}-B`,
          vendorOrSource: "Walk-in & Card Terminal",
        },
        createdAt,
      })

      entries.push({
        id: nextId(),
        businessId: p.bizId,
        entryDate: `${month.ym}-22`,
        entryKind: "income",
        categoryId: "cat-inc-invoices",
        title: "B2B Corporate Account Invoices",
        amountMinorGbp: invoiceAmt,
        noteText: "Cleared BACS corporate retainers.",
        metadata: {
          paymentMethod: "bank_transfer",
          referenceNo: `INV-${month.ym.replace("-", "")}`,
          vendorOrSource: "Corporate Clients",
        },
        createdAt,
      })

      // Room Rent (1st of month)
      entries.push({
        id: nextId(),
        businessId: p.bizId,
        entryDate: `${month.ym}-01`,
        entryKind: "expense",
        categoryId: "cat-exp-rent",
        title: "Monthly Room Rent",
        amountMinorGbp: p.rent,
        noteText: "Scheduled landlord standing order.",
        metadata: {
          paymentMethod: "direct_debit",
          periodStart: `${month.ym}-01`,
          periodEnd: `${month.ym}-28`,
          referenceNo: `RENT-${month.ym}`,
          vendorOrSource: "Building Landlord",
        },
        createdAt,
      })

      // Staff Salaries (25th of month)
      for (const staff of p.salaries) {
        entries.push({
          id: nextId(),
          businessId: p.bizId,
          entryDate: `${month.ym}-25`,
          entryKind: "expense",
          categoryId: "cat-exp-salary",
          title: `Salary — ${staff.name}`,
          amountMinorGbp: staff.amount,
          noteText: `${staff.role} monthly payroll transfer.`,
          metadata: {
            staffName: staff.name,
            staffRole: staff.role,
            paymentMethod: "bank_transfer",
            periodStart: `${month.ym}-01`,
            periodEnd: `${month.ym}-28`,
            referenceNo: `PAY-${month.ym}`,
          },
          createdAt,
        })
      }

      // Utilities (10th)
      entries.push({
        id: nextId(),
        businessId: p.bizId,
        entryDate: `${month.ym}-10`,
        entryKind: "expense",
        categoryId: "cat-exp-utilities",
        title: "Electricity, Water & Fibre Internet",
        amountMinorGbp: Math.round(p.utilities * month.factor),
        noteText: "Metered commercial utility bill.",
        metadata: {
          paymentMethod: "direct_debit",
          referenceNo: `UTL-${month.ym}`,
        },
        createdAt,
      })

      // Supplies & Inventory (12th)
      entries.push({
        id: nextId(),
        businessId: p.bizId,
        entryDate: `${month.ym}-12`,
        entryKind: "expense",
        categoryId: "cat-exp-supplies",
        title: "Stock, Consumables & Packaging",
        amountMinorGbp: Math.round(p.supplies * month.factor),
        noteText: "Monthly wholesale replenishment invoice.",
        metadata: {
          paymentMethod: "bank_transfer",
          referenceNo: `SUP-${month.ym}`,
        },
        createdAt,
      })

      // Tax (20th)
      entries.push({
        id: nextId(),
        businessId: p.bizId,
        entryDate: `${month.ym}-20`,
        entryKind: "expense",
        categoryId: "cat-exp-tax",
        title: "HMRC VAT & Statutory Tax Provision",
        amountMinorGbp: Math.round(p.tax * month.factor),
        noteText: "Monthly VAT & business rates accrual payment.",
        metadata: {
          paymentMethod: "bank_transfer",
          referenceNo: `TAX-${month.ym}`,
        },
        createdAt,
      })

      // Marketing / Maintenance in Nov & Oct
      if (month.ym === "2026-10" || month.ym === "2026-11") {
        entries.push({
          id: nextId(),
          businessId: p.bizId,
          entryDate: `${month.ym}-16`,
          entryKind: "expense",
          categoryId: "cat-exp-marketing",
          title: "Local Signage & Digital Promo",
          amountMinorGbp: p.marketing,
          noteText: "Neighborhood listing & seasonal flyers.",
          metadata: { paymentMethod: "card" },
          createdAt,
        })

        entries.push({
          id: nextId(),
          businessId: p.bizId,
          entryDate: `${month.ym}-18`,
          entryKind: "expense",
          categoryId: "cat-exp-maintenance",
          title: "Preventive Room & Equipment Check",
          amountMinorGbp: p.maintenance,
          noteText: "Routine PAT testing & HVAC filter cleaning.",
          metadata: { paymentMethod: "bank_transfer" },
          createdAt,
        })
      }

      // Fire Insurance & Gov Permits in designated renewal month
      if (month.ym === p.fireMonth) {
        entries.push({
          id: nextId(),
          businessId: p.bizId,
          entryDate: `${month.ym}-08`,
          entryKind: "expense",
          categoryId: "cat-exp-fire",
          title: "Annual Fire Insurance & Compliance Renewal",
          amountMinorGbp: p.fireAmount,
          noteText: `Policy ${p.firePolicy} with ${p.fireProvider}.`,
          metadata: {
            paymentMethod: "bank_transfer",
            policyNumber: p.firePolicy,
            providerName: p.fireProvider,
            expiryDate: p.fireExpiry,
            referenceNo: p.firePolicy,
          },
          createdAt,
        })
      }

      // Operational Note in Nov & Oct
      if (month.ym === "2026-10" || month.ym === "2026-11") {
        entries.push({
          id: nextId(),
          businessId: p.bizId,
          entryDate: `${month.ym}-26`,
          entryKind: "note",
          categoryId: "cat-note-ops",
          title: `Manager Review (${month.ym})`,
          amountMinorGbp: 0,
          noteText: p.noteSample,
          metadata: {
            noteTag: "daily_summary",
          },
          createdAt,
        })
      }
    }
  }

  // Extra specific recent daily entries in late Nov 2026 so Today / Week views shine
  entries.push(
    {
      id: nextId(),
      businessId: "biz-1",
      entryDate: "2026-11-28",
      entryKind: "income",
      categoryId: "cat-inc-commission",
      title: "Weekend Corporate Catering Order",
      amountMinorGbp: 185000,
      noteText: "80-box breakfast pastry platter for nearby law firm.",
      metadata: {
        paymentMethod: "bank_transfer",
        referenceNo: "CAT-2026-1128",
      },
      createdAt: "2026-11-28T16:30:00.000Z",
    },
    {
      id: nextId(),
      businessId: "biz-2",
      entryDate: "2026-11-28",
      entryKind: "note",
      categoryId: "cat-note-ops",
      title: "Fire Extinguisher & Exit Audit Scheduled",
      amountMinorGbp: 0,
      noteText:
        "Fire officer visiting Address 1 Building A Room 2 on 05 Dec ahead of FIR-2026-BG02 renewal.",
      metadata: {
        noteTag: "inspection",
      },
      createdAt: "2026-11-28T18:00:00.000Z",
    },
    {
      id: nextId(),
      businessId: "biz-3",
      entryDate: "2026-11-29",
      entryKind: "income",
      categoryId: "cat-inc-sales",
      title: "Sunday Morning Deli Rush",
      amountMinorGbp: 124500,
      noteText: "Opening shift sales till reconciliation.",
      metadata: {
        paymentMethod: "card",
        referenceNo: "POS-20261129-AM",
      },
      createdAt: "2026-11-29T12:15:00.000Z",
    }
  )

  return entries
}
