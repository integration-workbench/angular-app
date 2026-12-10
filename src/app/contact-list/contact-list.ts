import {Component, inject, signal} from '@angular/core';
import {MatListModule} from '@angular/material/list';
import {ContactService} from '../contact-service';
import {AsyncPipe} from '@angular/common';
import {Contact} from '../contacts';
import {finalize, Observable} from 'rxjs';

@Component({
  imports: [
    MatListModule
  ],
  selector: 'contact-list',
  styleUrl: './contact-list.css',
  templateUrl: './contact-list.html',
})
export class ContactListComponent {
  private contactService = inject(ContactService);
  isLoading = signal(false);
  contacts = signal<Contact[]>([]);

  ngOnInit() {
    this.isLoading.set(true);
    this.contactService.getContacts().pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: (result: Contact[]) => this.contacts.set(result),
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
    this.contactService.importHubSpot(source).pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: (result: Contact[]) => this.contacts.set(result),
        error: (error: Error) => console.error('Import refresh failed: ', error)
      });
  }
}
