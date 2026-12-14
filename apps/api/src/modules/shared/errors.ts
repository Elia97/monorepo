export const DOMAIN_ERROR_CODES = ['not_found', 'conflict', 'validation', 'unauthenticated', 'forbidden'] as const

export type DomainErrorCode = (typeof DOMAIN_ERROR_CODES)[number]

// Il codice è un'unione chiusa e non una stringa: chi traduce gli errori in risposte HTTP può
// così essere costretto dal compilatore a coprirli tutti.
export abstract class DomainError extends Error {
  readonly code: DomainErrorCode

  constructor(code: DomainErrorCode, message: string, options?: ErrorOptions) {
    super(message, options)
    this.code = code
    this.name = new.target.name
  }
}

export class NotFoundError extends DomainError {
  readonly resource: string
  readonly id: string

  constructor(resource: string, id: string) {
    super('not_found', `${resource} ${id} non trovato`)
    this.resource = resource
    this.id = id
  }
}

export class ConflictError extends DomainError {
  constructor(message: string, options?: ErrorOptions) {
    super('conflict', message, options)
  }
}

export interface ValidationIssue {
  field: string
  message: string
}

export class ValidationError extends DomainError {
  readonly issues: readonly ValidationIssue[]

  constructor(message: string, issues: readonly ValidationIssue[] = []) {
    super('validation', message)
    this.issues = issues
  }
}

export class UnauthenticatedError extends DomainError {
  constructor() {
    super('unauthenticated', 'sessione assente o scaduta')
  }
}

export class ForbiddenError extends DomainError {
  constructor() {
    super('forbidden', 'accesso non consentito')
  }
}
