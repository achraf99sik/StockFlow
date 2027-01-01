import { AccessAdministration } from './AccessAdministration.js';
import { OrganizationSettings } from './OrganizationSettings.js';

export function OrganizationAdministration() {
  return (
    <>
      <OrganizationSettings />
      <AccessAdministration />
    </>
  );
}
