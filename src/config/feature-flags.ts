import { config } from './env';

export const featureFlags = {
  adminPanels: config.features.adminPanels,
  relaxedCsp: config.security.relaxedCsp,
};

export default featureFlags;