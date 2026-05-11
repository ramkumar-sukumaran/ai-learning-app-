import {
  Component, Input, Output, EventEmitter, signal, computed
} from '@angular/core';
import { CommonModule } from '@angular/common';

export interface UploadResult {
  file: File;
  dataUrl: string;
}

@Component({
  selector: 'app-image-upload',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './image-upload.component.html',
  styleUrl: './image-upload.component.scss',
})
export class ImageUploadComponent {
  @Input() accept = 'image/jpeg,image/png,image/webp';
  @Input() maxSizeMb = 10;
  @Input() modelLabel = 'model';
  @Input() runLabel = 'Run Model';

  @Output() fileSelected = new EventEmitter<UploadResult>();
  @Output() runClicked = new EventEmitter<UploadResult>();

  readonly dragging = signal(false);
  readonly preview = signal<string | null>(null);
  readonly file = signal<File | null>(null);
  readonly error = signal<string | null>(null);

  readonly canRun = computed(() => this.file() !== null);

  onDragOver(e: DragEvent): void {
    e.preventDefault();
    this.dragging.set(true);
  }

  onDragLeave(): void {
    this.dragging.set(false);
  }

  onDrop(e: DragEvent): void {
    e.preventDefault();
    this.dragging.set(false);
    const files = e.dataTransfer?.files;
    if (files?.length) this.processFile(files[0]);
  }

  onFileInput(e: Event): void {
    const input = e.target as HTMLInputElement;
    if (input.files?.length) this.processFile(input.files[0]);
  }

  onRun(): void {
    const f = this.file();
    const p = this.preview();
    if (f && p) this.runClicked.emit({ file: f, dataUrl: p });
  }

  clear(): void {
    this.file.set(null);
    this.preview.set(null);
    this.error.set(null);
  }

  private processFile(file: File): void {
    this.error.set(null);
    if (file.size > this.maxSizeMb * 1024 * 1024) {
      this.error.set(`File exceeds ${this.maxSizeMb}MB limit.`);
      return;
    }
    if (!file.type.startsWith('image/')) {
      this.error.set('Please upload an image file (JPG, PNG, WebP).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      this.file.set(file);
      this.preview.set(dataUrl);
      this.fileSelected.emit({ file, dataUrl });
    };
    reader.readAsDataURL(file);
  }
}
