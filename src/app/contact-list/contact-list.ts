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
  private contactService = inject(ContactService);
  displayedColumns: string[] = ['id', 'name', 'email'];

  @ViewChild(MatPaginator) paginator!: MatPaginator;

  isLoading = signal(false);
  contactPage = signal<ContactResponse | null>(null);

  ngOnInit() {
    this.loadPage(0 ,5);
  }

  loadPage(pageIndex: number, pageSize: number): void {
    this.isLoading.set(true);
    this.contactService.getContacts().pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: (result: ContactResponse) => this.contactPage.set(result),
        error: (error: Error) => console.error('Initial load failed: ', error)
      });
  }

  importHubSpot() {
    this.isLoading.set(true);
    this.importContactsByCrm('HUBSPOT');
  }

  importSalesforce() {
    this.isLoading.set(true);
    this.importContactsByCrm('SALESFORCE');
  }

  private importContactsByCrm(source: string) {
    this.contactService.importContacts(source).pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: (result: ContactResponse) => this.contactPage.set(result),
        error: (error: Error) => console.error('Import refresh failed: ', error)
      });
  }
}
