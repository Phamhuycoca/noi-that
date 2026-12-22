import featureInventory from "./features/inventory/stockBalance";
import featureMovements from "./features/inventory/movements";
import featureSuppliers from "./features/purchasing/suppliers";
import featureStaffReport from "./features/hr/staffReport";
import featureConversion from "./features/sales/conversion";
import featureEquipment from "./features/production/equipment";
import featureWarrantyReport from "./features/delivery/warrantyReport";
import featureNeeds from "./features/engineering/needs";
import featureLayout from "./features/engineering/layout";
import featureLedger from "./features/finance/ledger";
import featureDebts from "./features/finance/debts";
import featureProfit from "./features/finance/profit";
import featureSales from "./features/sales/monthlySales";
import featureProduction from "./features/production/productivity";
import featurePermissions from "./features/system/permissions";
import type { Row } from "./model";
import { context, type ReportContext } from "./shared/report";
export { money, active, reminders } from "./shared/report";
export const reports: Record<
  string,
  {
    title: string;
    group: number;
    dates: boolean;
    build?: (ctx: ReportContext) => Row[];
  }
> = {
  inventory: featureInventory,
  movements: featureMovements,
  suppliers: featureSuppliers,
  staffReport: featureStaffReport,
  conversion: featureConversion,
  equipment: featureEquipment,
  warrantyReport: featureWarrantyReport,
  needs: featureNeeds,
  planner: { title: "Bố trí nội thất 2D/3D", group: 2, dates: false },
  layout: featureLayout,
  ledger: featureLedger,
  debts: featureDebts,
  profit: featureProfit,
  sales: featureSales,
  production: featureProduction,
  permissions: featurePermissions,
};
export function report(key: string, rows: Row[], from: string, to: string) {
  return reports[key]?.build?.(context(rows, from, to)) ?? [];
}
