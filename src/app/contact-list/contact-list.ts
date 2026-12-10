import {Component, inject, signal, ViewChild} from '@angular/core';
import {MatListModule} from '@angular/material/list';
import {ContactService} from '../contact-service';
import {AsyncPipe} from '@angular/common';
import {Contact, ContactResponse} from '../contacts';
import {finalize, Observable} from 'rxjs';
import {
  MatCell, MatCellDef,
  MatColumnDef,
  MatHeaderCell, MatHeaderCellDef,
  MatHeaderRow,
  MatHeaderRowDef,
  MatRow,
  MatRowDef,
  MatTable, MatTableDataSource
} from '@angular/material/table';
import {MatPaginator} from '@angular/material/paginator';

type Theme = 'slate' | 'warm' | 'dark';

@Component({
  imports: [
    MatListModule,
    MatTable,
    MatHeaderRow,
    MatHeaderCell,
    MatRow,
    MatCell,
    MatColumnDef,
    MatRowDef,
    MatHeaderRowDef,
    MatCellDef,
    MatHeaderCellDef,
    MatPaginator
  ],
  selector: 'contact-list',
  styleUrl: './contact-list.css',
  templateUrl: './contact-list.html',
})
export class ContactListComponent {
  readonly theme = signal<Theme>('slate');
  private readonly nextTheme: Record<Theme, Theme> = {
    slate: 'warm',
    warm: 'dark',
    dark: 'slate',
  };
  private contactService = inject(ContactService);
  displayedColumns: string[] = ['id', 'name', 'email'];

  @ViewChild(MatPaginator) paginator!: MatPaginator;

  isLoading = signal(false);
  contactPage = signal<ContactResponse | null>(null);

  ngOnInit(): void {
    this.loadPage(0, 5);
  }

  loadPage(pageIndex: number, pageSize: number): void {
    this.isLoading.set(true);
    this.contactService.getContacts(pageIndex, pageSize).pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: (result: ContactResponse) => this.contactPage.set(result),
        error: (error: Error) => console.error('Initial load failed: ', error)
      });
  }

  importHubSpot(): void {
    this.isLoading.set(true);
    this.importContactsByCrm('HUBSPOT');
  }

  importSalesforce(): void {
    this.isLoading.set(true);
    this.importContactsByCrm('SALESFORCE');
  }

  private importContactsByCrm(source: string): void {
    this.contactService.importContacts(source).pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: (result: ContactResponse) => this.contactPage.set(result),
        error: (error: Error) => console.error('Import refresh failed: ', error)
      });
  }

  cycleTheme(): void {
    this.theme.update(current => this.nextTheme[current]);
  }
}
