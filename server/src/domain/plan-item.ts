import { randomUUID } from 'node:crypto';

/** Повторяет server-rust-legacy/src/domain/plan_item.rs. */
export class PlanItem {
  readonly id: string;
  readonly stage: string;
  readonly title: string;
  readonly description: string;
  readonly done: boolean;
  readonly monthFrom: number;
  readonly monthTo: number;

  private constructor(
    id: string,
    stage: string,
    title: string,
    description: string,
    monthFrom: number,
    monthTo: number,
  ) {
    this.id = id;
    this.stage = stage;
    this.title = title;
    this.description = description;
    this.done = false;
    this.monthFrom = monthFrom;
    this.monthTo = monthTo;
  }

  /** Эквивалент PlanItem::new - всегда свежий id, done всегда false. */
  static create(
    stage: string,
    title: string,
    description: string,
    monthFrom: number,
    monthTo: number,
  ): PlanItem {
    return new PlanItem(
      randomUUID(),
      stage,
      title,
      description,
      monthFrom,
      monthTo,
    );
  }
}
