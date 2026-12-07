import { Component, OnInit, OnDestroy, inject, signal, computed } from '@angular/core';
import { QueueService, QueueTicket } from '../../services/queue.service';

@Component({
  selector: 'app-file-attente',
  standalone: true,
  templateUrl: './file-attente.component.html',
  styleUrl: './file-attente.component.scss'
})
export class FileAttenteComponent implements OnInit, OnDestroy {
  private queueService = inject(QueueService);
  private eventSource: EventSource | null = null;
  private pollingInterval: ReturnType<typeof setInterval> | null = null;

  tickets = signal<QueueTicket[]>([]);
  mercureConnected = signal<boolean>(false);
  isLoading = signal<boolean>(true);
  isCallingNext = signal<boolean>(false);

  waitingTickets = computed(() =>
    this.tickets().filter((t) => t.status === 'WAITING')
  );

  calledTickets = computed(() =>
    this.tickets().filter((t) => t.status === 'CALLED')
  );

  doneTickets = computed(() =>
    this.tickets().filter((t) => t.status === 'DONE')
  );

  canCallNext = computed(() =>
    this.waitingTickets().length > 0 || this.calledTickets().length > 0
  );

  ngOnInit(): void {
    this.loadTickets();
    this.connectMercure();
    this.pollingInterval = setInterval(() => this.loadTickets(), 10000);
  }

  loadTickets(): void {
    this.queueService.getTickets().subscribe({
      next: (data) => {
        this.tickets.set(data);
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
      }
    });
  }

  appelerSuivant(): void {
    if (this.isCallingNext() || !this.canCallNext()) {
      return;
    }

    this.isCallingNext.set(true);
    this.queueService.callNextTicket().subscribe({
      next: (res) => {
        // Mise à jour locale immédiate en complément du flux Mercure
        this.tickets.update((current) =>
          current.map((ticket) => {
            if (res.called && ticket.id === res.called.id) {
              return res.called;
            }
            const completedMatch = res.completed.find((c) => c.id === ticket.id);
            return completedMatch ?? ticket;
          })
        );
        this.isCallingNext.set(false);
      },
      error: () => {
        this.isCallingNext.set(false);
      }
    });
  }

  private connectMercure(): void {
    this.eventSource = new EventSource(this.queueService.mercureUrl);

    this.eventSource.onopen = () => {
      this.mercureConnected.set(true);
    };

    this.eventSource.onmessage = (event) => {
      const updatedTicket: QueueTicket = JSON.parse(event.data);
      this.tickets.update((current) => {
        const exists = current.some((t) => t.id === updatedTicket.id);
        return exists
          ? current.map((t) => (t.id === updatedTicket.id ? updatedTicket : t))
          : [updatedTicket, ...current];
      });
    };

    this.eventSource.onerror = () => {
      this.mercureConnected.set(false);
    };
  }

  ngOnDestroy(): void {
    this.eventSource?.close();
    if (this.pollingInterval) {
      clearInterval(this.pollingInterval);
    }
  }
}