import { computed, Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class ModalStateService {
  private readonly openModalCount = signal(0);

  public readonly hasOpenModal = computed(() => this.openModalCount() > 0);

  public registerModalOpen(): void {
    this.openModalCount.update((count) => count + 1);
  }

  public registerModalClose(): void {
    this.openModalCount.update((count) => Math.max(0, count - 1));
  }
}
