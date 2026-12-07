import { Component, inject, signal } from '@angular/core';
import { QueueService, QueueTicket, VisitType } from '../../services/queue.service';

@Component({
  selector: 'app-borne',
  standalone: true,
  templateUrl: './borne.component.html',
  styleUrl: './borne.component.scss'
})
export class BorneComponent {
  private queueService = inject(QueueService);

  isLoading = signal<boolean>(false);
  lastTicket = signal<QueueTicket | null>(null);
  printerFallback = signal<boolean>(false);
  errorMessage = signal<string | null>(null);

  modalStep = signal<'CLOSED' | 'VISIT_TYPE' | 'PAYMENT'>('CLOSED');
  selectedVisitType = signal<VisitType>('Consultation');
  tpeError = signal<boolean>(false);

  openVisitTypeModal(): void {
    this.errorMessage.set(null);
    this.tpeError.set(false);
    this.modalStep.set('VISIT_TYPE');
  }

  selectVisitType(type: VisitType): void {
    this.selectedVisitType.set(type);
    this.tpeError.set(false);
    this.modalStep.set('PAYMENT');
  }

  chooseTpe(): void {
    this.tpeError.set(true);
  }

  selectChoiPay(): void {
    this.modalStep.set('CLOSED');
    this.tpeError.set(false);
    this.generateTicket(this.selectedVisitType());
  }

  closeModal(): void {
    this.modalStep.set('CLOSED');
    this.tpeError.set(false);
  }

  private generateTicket(visitType: VisitType): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    this.printerFallback.set(false);

    this.queueService.createTicket(visitType).subscribe({
      next: (ticket) => {
        this.lastTicket.set(ticket);
        this.isLoading.set(false);

        this.queueService.printTicket(ticket).subscribe({
          error: () => this.printerFallback.set(true)
        });
      },
      error: () => {
        this.isLoading.set(false);
        this.errorMessage.set('Impossible de contacter le serveur. Veuillez réessayer.');
      }
    });
  }
}