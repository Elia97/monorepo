// I payload portano gli id degli aggregati e i dati che un consumatore non può ricavare da solo.
// L'istante c'è dove è un fatto di dominio, non dove basta il created_at della riga di outbox.
export interface DomainEventPayloads {
  ArticlePublished: {
    articleId: string
    authorId: string
    publishedAt: string
  }
}

export type DomainEventType = keyof DomainEventPayloads

export type DomainEvent<T extends DomainEventType = DomainEventType> = {
  [K in DomainEventType]: { type: K; payload: DomainEventPayloads[K] }
}[T]

// Il Record obbliga a elencarli tutti: un evento aggiunto al tipo e non qui non compila. Il worker
// ha bisogno dell'elenco a runtime, perché legge event_type dall'outbox come stringa.
const REGISTRY: Record<DomainEventType, true> = {
  ArticlePublished: true,
}

export const DOMAIN_EVENT_TYPES = Object.keys(REGISTRY) as DomainEventType[]

export const isDomainEventType = (value: string): value is DomainEventType =>
  (DOMAIN_EVENT_TYPES as readonly string[]).includes(value)

export type EventHandler<T extends DomainEventType> = (payload: DomainEventPayloads[T]) => Promise<void>

export type HandlerRegistry = {
  [K in DomainEventType]?: readonly EventHandler<K>[]
}
