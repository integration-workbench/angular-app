import {Component, inject, signal, ViewChild} from '@angular/core';
import {HttpErrorResponse} from '@angular/common/http';
import {MatListModule} from '@angular/material/list';
import {MatButtonModule} from '@angular/material/button';
import {MatInputModule} from '@angular/material/input';
import {MatSnackBar} from '@angular/material/snack-bar';
import {ContactService} from '../contact-service';
import {Contact, ContactResponse} from '../contact';
import {finalize} from 'rxjs';
import {
  MatCell,
  MatCellDef,
  MatColumnDef,
  MatHeaderCell,
  MatHeaderCellDef,
  MatHeaderRow,
  MatHeaderRowDef,
  MatRow,
  MatRowDef,
  MatTable,
  MatTableModule
} from '@angular/material/table';
import {MatPaginator} from '@angular/material/paginator';
import {
  AbstractControl,
  FormBuilder,
  FormsModule,
  ReactiveFormsModule,
  ValidationErrors,
  Validators
} from '@angular/forms';
import {MatProgressSpinner} from '@angular/material/progress-spinner';
import {MatTooltip} from '@angular/material/tooltip';

type Theme = 'light' | 'dark';

function atLeastOneField(group: AbstractControl): ValidationErrors | null {
  const {firstName, lastName, email} = group.value;
  return [firstName, lastName, email].some(value => value?.trim()) ? null : {empty: true};
}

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
    MatPaginator,
    MatButtonModule,
    MatInputModule,
    MatTableModule,
    FormsModule,
    ReactiveFormsModule,
    MatProgressSpinner,
    MatTooltip,
  ],
  selector: 'contact-list',
  host: {'[attr.data-theme]': 'theme()'},
  styleUrl: './contact-list.css',
  templateUrl: './contact-list.html',
})
export class ContactListComponent {
  readonly theme = signal<Theme>('light');
  private contactService = inject(ContactService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly formBuilder = inject(FormBuilder).nonNullable;
  protected readonly editingContact = signal<Contact | null>(null);
  protected readonly editForm = this.formBuilder.group({
    firstName: ['', Validators.maxLength(50)],
    lastName: ['', Validators.maxLength(80)],
    email: ['', Validators.email],
  }, {validators: atLeastOneField});
  displayedColumns: string[] = ['id', 'firstName', 'lastName', 'email', 'actions'];

  @ViewChild(MatPaginator) paginator!: MatPaginator;

  isLoading = signal(false);
  loadFailed = signal(false);
  private lastRequest = {pageIndex: 0, pageSize: 5};
  isSaving = signal(false);
  isLoadingLatest = signal(false);
  protected readonly conflictedContact = signal<Contact | null>(null);
  contactPage = signal<ContactResponse | null>(null);

  ngOnInit(): void {
    this.loadPage(0, 5);
  }

  loadPage(pageIndex: number, pageSize: number): void {
    this.lastRequest = {pageIndex, pageSize};
    this.loadFailed.set(false);
    this.isLoading.set(true);
    this.contactService.getContacts(pageIndex, pageSize).pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: (result: ContactResponse) => this.contactPage.set(result),
        error: (error: Error) => {
          console.error('Loading contacts failed: ', error);
          this.loadFailed.set(true);
        }
      });
  }

  retryLoad(): void {
    this.loadPage(this.lastRequest.pageIndex, this.lastRequest.pageSize);
  }

  startEdit(contact: Contact): void {
    this.editForm.reset(contact);
    this.editingContact.set(contact);
  }

  cancelEdit(): void {
    this.editingContact.set(null);
  }

  saveEdit(): void {
    if (this.isSaving() || this.isLoadingLatest()) return;

    const editing = this.editingContact();
    if (!editing) return;
    if (this.editForm.invalid) {
      this.editForm.markAllAsTouched();
      return;
    }
    const contact = {...editing, ...this.editForm.getRawValue()};

    this.isSaving.set(true);
    this.contactService
      .updateContact(contact, editing.version)
      .pipe(finalize(() => this.isSaving.set(false)))
      .subscribe({
        next: savedContact => {
          this.replaceInPage(savedContact);

          if (this.editingContact() === editing) {
            this.cancelEdit();
          }
          this.snackBar.open('Contact saved locally', undefined, {duration: 3000});
        },
        error: (error: HttpErrorResponse) => {
          if (error.status === 409) this.conflictedContact.set(editing);
          const message = error.status === 409
            ? 'This contact changed since you loaded it. Your edits are still here, but not saved.'
            : 'Could not save the contact. Your edits are still here, so you can try again.';
          this.snackBar.open(message, 'Dismiss');
        },
      });
  }

  loadLatest(): void {
    const editing = this.editingContact();
    if (!editing || this.isSaving() || this.isLoadingLatest()) return;

    this.isLoadingLatest.set(true);
    this.contactService.getContact(editing.id)
      .pipe(finalize(() => this.isLoadingLatest.set(false)))
      .subscribe({
        next: latest => {
          this.replaceInPage(latest);
          // The user may have cancelled or opened another row meanwhile
          if (this.editingContact() === editing) this.cancelEdit();
          this.snackBar.dismiss();
        },
        error: () => this.snackBar.open(
          'Could not load the latest version. Please try again', 'Dismiss'),
      })
  }

  importHubSpot(): void {
    this.isLoading.set(true);
    this.importContactsByCrm('HUBSPOT');
  }

  importSalesforce(): void {
    this.isLoading.set(true);
    this.importContactsByCrm('SALESFORCE');
  }

  toggleTheme(): void {
    this.theme.update(current => current === 'light' ? 'dark' : 'light');
  }


  private importContactsByCrm(source: string): void {
    this.contactService.importContacts(source).pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: (result: ContactResponse) => {
          this.loadFailed.set(false);
          this.contactPage.set(result);
        },
        error: (error: Error) => {
          const crm = source === 'HUBSPOT' ? 'HubSpot' : 'Salesforce';
          this.snackBar.open(`Something went wrong with the ${crm} import. Please try again.`, 'Dismiss');
        }
      });
  }

  private replaceInPage(updated: Contact): void {
    this.contactPage.update(page => {
      if (!page) return page;

      return {
        ...page,
        contacts: page.contacts.map(contact =>
          contact.id === updated.id ? updated : contact),
      };
    });
  }
}
