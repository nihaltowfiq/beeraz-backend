export class ProductUpdatedEvent {
  constructor(
    public readonly productId: string,
    public readonly changes: Record<string, unknown>,
    public readonly occurredAt: string = new Date().toISOString(),
  ) {}
}
