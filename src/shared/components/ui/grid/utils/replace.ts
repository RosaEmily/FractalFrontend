export const buildRedirectPath = (
  template: string,
  data: Record<string, unknown>,
  params?: string | string[] | null,
) => {
  let path = template;
  const paramList = Array.isArray(params) ? params : params ? [params] : [];
  paramList.forEach((param) => {
    path = path.replace(`{${param}}`, String(data[param]));
  });
  return path;
};
