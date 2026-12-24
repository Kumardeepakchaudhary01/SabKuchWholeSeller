export const ADMIN_BROWSER_BFF_PREFIX = '/bff';
export const PRIVATE_ADMIN_API_PREFIX = '/api/v1/admin';

export function isPrivateAdminApiUrl(url: string): boolean {
  return url.includes(PRIVATE_ADMIN_API_PREFIX);
}

export function assertBrowserUsesAdminBff(url: string): void {
  if (isPrivateAdminApiUrl(url)) {
    throw new Error('Browser components must not call private Admin APIs directly.');
  }
}
