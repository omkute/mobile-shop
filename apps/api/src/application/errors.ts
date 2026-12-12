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
