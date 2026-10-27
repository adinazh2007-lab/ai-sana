export interface UserData {
  id: string;
  email: string;
  passwordHash: string;
  createdAt: Date;
}

/**
 * Повторяет server-rust-legacy/src/domain/user.rs. passwordHash никогда
 * не попадает в JSON (toJSON эквивалентен #[serde(skip_serializing)]) -
 * страховка на случай, если экземпляр случайно вернут из контроллера
 * напрямую вместо отдельного DTO.
 */
export class User {
  readonly id: string;
  readonly email: string;
  readonly passwordHash: string;
  readonly createdAt: Date;

  constructor(data: UserData) {
    this.id = data.id;
    this.email = data.email;
    this.passwordHash = data.passwordHash;
    this.createdAt = data.createdAt;
  }

  publicId(): string {
    return this.id;
  }

  toJSON(): Omit<UserData, 'passwordHash'> {
    return { id: this.id, email: this.email, createdAt: this.createdAt };
  }
}
