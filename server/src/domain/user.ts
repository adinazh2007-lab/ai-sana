export interface UserData {
  id: string;
  email: string;
  passwordHash: string;
  name: string | null;
  gpa: number | null;
  ielts: number | null;
  monthlyBudget: number | null;
  targetField: string | null;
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
  readonly name: string | null;
  readonly gpa: number | null;
  readonly ielts: number | null;
  readonly monthlyBudget: number | null;
  readonly targetField: string | null;
  readonly createdAt: Date;

  constructor(data: UserData) {
    this.id = data.id;
    this.email = data.email;
    this.passwordHash = data.passwordHash;
    this.name = data.name;
    this.gpa = data.gpa;
    this.ielts = data.ielts;
    this.monthlyBudget = data.monthlyBudget;
    this.targetField = data.targetField;
    this.createdAt = data.createdAt;
  }

  publicId(): string {
    return this.id;
  }

  toJSON(): Omit<UserData, 'passwordHash'> {
    return {
      id: this.id,
      email: this.email,
      name: this.name,
      gpa: this.gpa,
      ielts: this.ielts,
      monthlyBudget: this.monthlyBudget,
      targetField: this.targetField,
      createdAt: this.createdAt,
    };
  }
}
