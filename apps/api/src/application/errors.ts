export class EmailAlreadyTakenError extends Error {
  constructor() {
    super('Email is already taken');
    this.name = 'EmailAlreadyTakenError';
  }
}

export class InvalidCredentialsError extends Error {
  constructor() {
    super('Invalid email or password');
    this.name = 'InvalidCredentialsError';
  }
}

export class ProductNotFoundError extends Error {
  constructor() {
    super('Product not found');
    this.name = 'ProductNotFoundError';
  }
}

export class InsufficientStockError extends Error {
  constructor(
    public readonly availableStock: number,
    message = 'Insufficient stock',
  ) {
    super(message);
    this.name = 'InsufficientStockError';
  }
}

export class CartFullError extends Error {
  constructor() {
    super('Cart is full');
    this.name = 'CartFullError';
  }
}

export class CartItemNotFoundError extends Error {
  constructor() {
    super('Cart item not found');
    this.name = 'CartItemNotFoundError';
  }
}
