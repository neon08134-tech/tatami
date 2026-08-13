export class Counter {
  value = 0;

  increment(): void {
    this.value++;
  }

  decrement(): void {
    this.value = Math.max(0, this.value - 1);
  }

  reset(): void {
    this.value = 0;
  }
}
