import { Component, OnDestroy } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-file-viewer',
  imports: [CommonModule],
  templateUrl: './file-viewer.component.html',
  styleUrls: ['./file-viewer.component.scss'],
})
export class FileViewerComponent implements OnDestroy {
  fileUrl: SafeResourceUrl | null = null;
  rawUrl: string | null = null; // store raw blob URL here
  fileType: string | null = null;
  textContent: string | null = null;

  constructor(private router: Router, private sanitizer: DomSanitizer) {
    const navigation = this.router.getCurrentNavigation();
    if (navigation?.extras.state) {
      this.rawUrl = navigation.extras.state['fileUrl'] || null;
      this.fileType = navigation.extras.state['fileType'] || null;

      if (this.rawUrl) {
        this.fileUrl = this.sanitizer.bypassSecurityTrustResourceUrl(
          this.rawUrl
        );
      }

      if (this.fileUrl && this.fileType?.startsWith('text/')) {
        fetch(this.rawUrl!)
          .then((res) => res.text())
          .then((text) => (this.textContent = text))
          .catch((e) => {
            console.error('Failed to load text content', e);
            this.textContent = 'Failed to load content';
          });
      }
    }
  }

  ngOnDestroy() {
    if (this.rawUrl) {
      URL.revokeObjectURL(this.rawUrl);
    }
  }
}
