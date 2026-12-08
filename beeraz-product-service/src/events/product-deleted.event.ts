export class ProductDeletedEvent {
  constructor(
    public readonly productId: string,
    public readonly occurredAt: string = new Date().toISOString(),
  ) {}
}
