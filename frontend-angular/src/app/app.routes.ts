import { Routes } from '@angular/router';
import { BorneComponent } from './pages/borne/borne.component';
import { FileAttenteComponent } from './pages/file-attente/file-attente.component';

export const routes: Routes = [
  { path: 'borne', component: BorneComponent },
  { path: 'tv', component: FileAttenteComponent },
  { path: '', redirectTo: 'borne', pathMatch: 'full' }
];