import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { AuthService } from '@app/services/authService';

@Component({
  selector: 'app-edit-username-modal',
  standalone: true,
  imports: [FormsModule, MatDialogModule],
  templateUrl: 'edit-username-modal.html',
  styleUrl: 'edit-username-modal.scss',
})
export class EditUsernameModal {
  private authService = inject(AuthService);
  private dialogRef = inject(MatDialogRef<EditUsernameModal>);

  public username = this.authService.getCurrentSession()?.username ?? '';
  public errorMessage: string | null = null;
  public isSaving = false;

  onSave(): void {
    const newUsername = this.username.trim();

    if (newUsername.length < 3 || newUsername.length > 30) {
      this.errorMessage = 'Username must be between 3 and 30 characters.';
      return;
    }

    if (newUsername === this.authService.getCurrentSession()?.username) {
      this.dialogRef.close();
      return;
    }

    this.isSaving = true;
    this.authService.updateUsername(newUsername).subscribe({
      next: () => this.dialogRef.close(),
      error: (errorResponse) => {
        this.isSaving = false;
        this.errorMessage =
          errorResponse?.error?.error ||
          errorResponse?.error?.message ||
          'An error occurred while updating your username.';
      },
    });
  }

  onCancel(): void {
    this.dialogRef.close();
  }
}
