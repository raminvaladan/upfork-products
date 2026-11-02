/** What a service can fail with, so pages can show the right state instead of "something went wrong". */
export type ApiErrorCode = "not_found" | "invalid" | "sold_out" | "network" | "not_configured"

export class ApiError extends Error {
  readonly code: ApiErrorCode

  constructor(code: ApiErrorCode, message: string) {
    super(message)
    this.name = "ApiError"
    this.code = code
  }
}
