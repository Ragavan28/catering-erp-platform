export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(code: string, message: string, statusCode = 400, details?: unknown) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.statusCode = statusCode;
    this.details = details;
    Object.setPrototypeOf(this, AppError.prototype);
  }

  static badRequest(message: string, details?: unknown) {
    return new AppError('BAD_REQUEST', message, 400, details);
  }

  static unauthorized(message = 'Authentication required') {
    return new AppError('UNAUTHORIZED', message, 401);
  }

  static forbidden(message = 'Insufficient permissions for this action') {
    return new AppError('FORBIDDEN', message, 403);
  }

  static notFound(entity: string, id?: string) {
    return new AppError('NOT_FOUND', id ? `${entity} (${id}) not found` : `${entity} not found`, 404);
  }

  static conflict(message: string, details?: unknown) {
    return new AppError('CONFLICT', message, 409, details);
  }

  static dependencyViolation(message: string, dependents: string[]) {
    return new AppError('MODULE_DEPENDENCY_VIOLATION', message, 409, { dependents });
  }

  static moduleDisabled(moduleId: string) {
    return new AppError('MODULE_DISABLED', `Module "${moduleId}" is currently disabled`, 503, { moduleId });
  }

  static validationFailed(message: string, details: unknown) {
    return new AppError('VALIDATION_FAILED', message, 422, details);
  }
}
