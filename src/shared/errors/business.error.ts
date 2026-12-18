export class BusinessError extends Error {
  public code: string;
  public errors: string[] | Record<string, string[]>;
  public httpCode?: number;

  constructor(
    message: string,
    code: string,
    errors?: string[] | Record<string, string[]>,
    httpCode?: number
  ) {
    super(message);
    this.code = code;
    this.errors = errors ?? [];
    this.httpCode = httpCode;
  }
}
