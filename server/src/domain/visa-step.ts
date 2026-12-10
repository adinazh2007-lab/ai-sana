export interface VisaStepData {
  id: string;
  countrySlug: string;
  order: number;
  title: string;
  description: string;
}

/** Один шаг пошаговой инструкции по визе. */
export class VisaStep implements VisaStepData {
  readonly id: string;
  readonly countrySlug: string;
  readonly order: number;
  readonly title: string;
  readonly description: string;

  constructor(data: VisaStepData) {
    this.id = data.id;
    this.countrySlug = data.countrySlug;
    this.order = data.order;
    this.title = data.title;
    this.description = data.description;
  }
}
