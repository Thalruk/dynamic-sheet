import { NgTemplateOutlet } from '@angular/common';
import {
  ConnectedPosition,
  Overlay,
  OverlayPositionBuilder,
  OverlayRef,
} from '@angular/cdk/overlay';
import { ComponentPortal } from '@angular/cdk/portal';
import {
  Component,
  Directive,
  ElementRef,
  inject,
  input,
  OnDestroy,
  TemplateRef,
} from '@angular/core';

export type TooltipTemplateContext = Record<string, unknown>;

@Component({
  selector: 'app-overlay-tooltip-host',
  standalone: true,
  imports: [NgTemplateOutlet],
  template: `
    <div
      class="rounded-lg border p-3 text-xs shadow-xl bg-[var(--mat-sys-surface)] text-[var(--mat-sys-on-surface)] max-h-[calc(100vh-2rem)] overflow-y-auto"
      [style.width.px]="widthPx"
      [style.maxWidth]="'calc(100vw - 2rem)'"
    >
      <ng-container *ngTemplateOutlet="template; context: context" />
    </div>
  `,
})
export class OverlayTooltipHost {
  public template!: TemplateRef<unknown>;
  public context: TooltipTemplateContext = {};
  public widthPx = 256;
}

const DEFAULT_POSITIONS: ConnectedPosition[] = [
  {
    originX: 'center',
    originY: 'top',
    overlayX: 'center',
    overlayY: 'bottom',
    offsetY: -8,
  },
  {
    originX: 'center',
    originY: 'bottom',
    overlayX: 'center',
    overlayY: 'top',
    offsetY: 8,
  },
  {
    originX: 'end',
    originY: 'top',
    overlayX: 'end',
    overlayY: 'bottom',
    offsetY: -8,
  },
  {
    originX: 'start',
    originY: 'top',
    overlayX: 'start',
    overlayY: 'bottom',
    offsetY: -8,
  },
];

@Directive({
  selector: '[appOverlayTooltip]',
  standalone: true,
  host: {
    '(mouseenter)': 'show()',
    '(mouseleave)': 'hide()',
    '(focusin)': 'show()',
    '(focusout)': 'onFocusOut($event)',
  },
})
export class OverlayTooltipDirective implements OnDestroy {
  public readonly template = input.required<TemplateRef<unknown>>({
    alias: 'appOverlayTooltip',
  });
  public readonly context = input<TooltipTemplateContext>(
    {},
    { alias: 'appOverlayTooltipContext' },
  );
  public readonly width = input<number>(256, {
    alias: 'appOverlayTooltipWidth',
  });
  public readonly disabled = input<boolean>(false, {
    alias: 'appOverlayTooltipDisabled',
  });
  public readonly interactive = input<boolean>(false, {
    alias: 'appOverlayTooltipInteractive',
  });

  private readonly overlay = inject(Overlay);
  private readonly positionBuilder = inject(OverlayPositionBuilder);
  private readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);

  private overlayRef: OverlayRef | null = null;

  public ngOnDestroy(): void {
    this.destroyOverlay();
  }

  protected show(): void {
    if (this.disabled()) {
      return;
    }

    if (!this.overlayRef) {
      const positionStrategy = this.positionBuilder
        .flexibleConnectedTo(this.elementRef)
        .withPositions(DEFAULT_POSITIONS)
        .withViewportMargin(16)
        .withPush(true);

      const panelClasses = this.interactive() ? [] : ['pointer-events-none'];

      this.overlayRef = this.overlay.create({
        positionStrategy,
        scrollStrategy: this.overlay.scrollStrategies.reposition(),
        hasBackdrop: false,
        panelClass: panelClasses,
      });
    }

    if (!this.overlayRef.hasAttached()) {
      const portal = new ComponentPortal(OverlayTooltipHost);
      const componentRef = this.overlayRef.attach(portal);
      componentRef.instance.template = this.template();
      componentRef.instance.context = this.context();
      componentRef.instance.widthPx = this.width();
      this.overlayRef.updatePosition();
    }
  }

  protected hide(): void {
    this.destroyOverlay();
  }

  protected onFocusOut(event: FocusEvent): void {
    const host = this.elementRef.nativeElement;
    const nextTarget = event.relatedTarget as Node | null;
    if (nextTarget && host.contains(nextTarget)) {
      return;
    }
    this.hide();
  }

  private destroyOverlay(): void {
    if (this.overlayRef) {
      this.overlayRef.dispose();
      this.overlayRef = null;
    }
  }
}
