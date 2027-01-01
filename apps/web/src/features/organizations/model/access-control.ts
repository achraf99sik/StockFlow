export { PERMISSION_CATALOG } from '@stockflow/contracts';

export interface OrganizationSettingsFormValues {
  name: string;
  timezone: string;
  defaultCurrency: string;
  allowNegativeStock: boolean;
}
