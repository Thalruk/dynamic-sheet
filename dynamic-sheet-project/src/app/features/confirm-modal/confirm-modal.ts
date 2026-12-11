import { Component, HostListener, inject, input, OnDestroy, OnInit, output } from '@angular/core';
import { ModalStateService } from '../../core/services/modal-state.service';

@Component({
  selector: 'app-confirm-modal',
  standalone: true,
  templateUrl: './confirm-modal.html',
})
export class ConfirmModal implements OnInit, OnDestroy {
  private readonly modalStateService = inject(ModalStateService);

  public readonly title = input('Confirm Action');
  public readonly message = input('Are you sure you want to continue?');
  public readonly confirmLabel = input('Confirm');
  public readonly cancelLabel = input('Cancel');
  public readonly destructive = input(true);

  public readonly confirmed = output<void>();
  public readonly cancelled = output<void>();

  public ngOnInit(): void {
    this.modalStateService.registerModalOpen();
  }

  public ngOnDestroy(): void {
    this.modalStateService.registerModalClose();
  }

  @HostListener('window:keydown.escape', ['$event'])
  protected onEscapeKey(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.onCancel();
  }

  protected onConfirm(): void {
    this.confirmed.emit();
  }

  protected onCancel(): void {
    this.cancelled.emit();
  }
}
