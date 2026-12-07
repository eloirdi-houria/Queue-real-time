import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export type VisitType = 'Consultation' | 'Contrôle';

export interface QueueTicket {
  id: number;
  ticketNumber: string;
  patientLabel: string;
  visitType: VisitType;
  status: 'WAITING' | 'CALLED' | 'DONE';
  createdAt: string;
}

export interface CallNextResponse {
  called: QueueTicket | null;
  completed: QueueTicket[];
}

@Injectable({ providedIn: 'root' })
export class QueueService {
  private http = inject(HttpClient);

  private readonly apiUrl = 'http://localhost:8100/api/queue'; //url backend symfony
  private readonly printUrl = 'http://localhost:3001/print'; //url mecroservice nodejs
  public readonly mercureUrl = 
    'http://localhost:3002/.well-known/mercure?topic=' +
    encodeURIComponent('https://demo.local/queue/updates');     //url mercure update

    
  getTickets(): Observable<QueueTicket[]> {
    return this.http.get<QueueTicket[]>(`${this.apiUrl}/tickets`);
  }

  createTicket(visitType: VisitType): Observable<QueueTicket> {
    return this.http.post<QueueTicket>(`${this.apiUrl}/tickets`, { visitType });
  }

  callNextTicket(): Observable<CallNextResponse> {
    return this.http.post<CallNextResponse>(`${this.apiUrl}/call-next`, {});
  }

  printTicket(ticket: QueueTicket): Observable<{ success: boolean; message: string }> {
    return this.http.post<{ success: boolean; message: string }>(this.printUrl, ticket);
  }
}