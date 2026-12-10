export type DomainErrorCode =
  | 'VALIDATION_ERROR'
  | 'NOT_FOUND'
  | 'FORBIDDEN'
  | 'CONFLICT'
  | 'INSUFFICIENT_BALANCE'
  | 'POLICY_VIOLATION';

/**
 * Error base de dominio agnóstico de HTTP y ORM.
 */
export class DomainError extends Error {
  constructor(
    public readonly code: DomainErrorCode,
    message: string,
    public readonly details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = new.target.name;
  }
}

export class ValidationDomainError extends DomainError {
  constructor(message: string, details?: Record<string, unknown>) {
    super('VALIDATION_ERROR', message, details);
  }
}

export class NotFoundDomainError extends DomainError {
  constructor(message: string, details?: Record<string, unknown>) {
    super('NOT_FOUND', message, details);
  }
}

export class ForbiddenDomainError extends DomainError {
  constructor(message: string, details?: Record<string, unknown>) {
    super('FORBIDDEN', message, details);
  }
}

export class ConflictDomainError extends DomainError {
  constructor(message: string, details?: Record<string, unknown>) {
    super('CONFLICT', message, details);
  }
}

export class InsufficientBalanceError extends DomainError {
  constructor(available: number, requested: number) {
    super(
      'INSUFFICIENT_BALANCE',
      `Saldo de días compensatorios insuficiente: disponible ${available}, solicitado ${requested}.`,
      { available, requested },
    );
  }
}

export class PolicyViolationError extends DomainError {
  constructor(message: string, details?: Record<string, unknown>) {
    super('POLICY_VIOLATION', message, details);
  }
}
