import { CommonModule } from '@angular/common';
import { Component, ViewChild, ElementRef } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import * as faceapi from 'face-api.js';



@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss']
})
export class AppComponent {
  title = 'face-mosaic';
  imageSrc: string | ArrayBuffer | null = null;
  @ViewChild('faceCanvas', { static: false }) faceCanvas!: ElementRef<HTMLCanvasElement>;
  faces: any[] = [];
  loading = false;
  originalImage: HTMLImageElement | null = null;

  async onFileSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;
    const file = input.files[0];
    const allowedTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/bmp', 'image/gif'];
    if (!allowedTypes.includes(file.type)) {
      alert('請選擇支援的圖片格式');
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      this.imageSrc = reader.result;
      setTimeout(() => this.drawImageToCanvas(), 0);
    };
    reader.readAsDataURL(file);
  }

  drawImageToCanvas() {
    if (!this.imageSrc || !this.faceCanvas) return;
    const canvas = this.faceCanvas.nativeElement;
    const ctx = canvas.getContext('2d');
    const img = new window.Image();
    img.onload = () => {
      this.originalImage = img;
      canvas.width = img.width;
      canvas.height = img.height;
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
      ctx?.drawImage(img, 0, 0, img.width, img.height);
    };
    img.src = this.imageSrc as string;
  }

  async ngAfterViewInit() {
    await this.loadModels();
  }

  async loadModels() {
    this.loading = true;
    await Promise.all([
      faceapi.nets.ssdMobilenetv1.loadFromUri('/assets/models'),
      // faceapi.nets.faceLandmark68Net.loadFromUri('/assets/models'),
      // faceapi.nets.faceRecognitionNet.loadFromUri('/assets/models')
    ]);
    this.loading = false;
  }

  async detectAndMosaic() {
    console.log('開始偵測人臉');
    if (!this.faceCanvas) return;
    const canvas = this.faceCanvas.nativeElement;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const detections = await faceapi.detectAllFaces(canvas);
    // 記錄每個人臉區塊與 mosaic 狀態
    this.faces = detections.map((det: any, idx: number) => {
      let { x, y, width, height } = det.box;
      x = Math.max(0, Math.floor(x));
      y = Math.max(0, Math.floor(y));
      width = Math.min(canvas.width - x, Math.ceil(width));
      height = Math.min(canvas.height - y, Math.ceil(height));
      return { id: idx, x, y, width, height, mosaic: true };
    });
    // 先重繪原圖
    if (this.originalImage) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(this.originalImage, 0, 0, canvas.width, canvas.height);
    }
    // 馬賽克處理
    this.faces.forEach(face => {
      if (face.mosaic) {
        this.applyMosaic(ctx, face.x, face.y, face.width, face.height, 20);
      }
    });
  }

  // 點擊 canvas，還原馬賽克區塊
  onCanvasClick(event: MouseEvent) {
    if (!this.faceCanvas || !this.originalImage) return;
    const canvas = this.faceCanvas.nativeElement;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = (event.clientX - rect.left) * scaleX;
    const y = (event.clientY - rect.top) * scaleY;
    // 找到被點擊的人臉區塊
    const face = this.faces.find(f =>
      f.mosaic &&
      x >= f.x && x <= f.x + f.width &&
      y >= f.y && y <= f.y + f.height
    );
    if (face) {
      // 還原該區塊
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(
          this.originalImage,
          face.x, face.y, face.width, face.height,
          face.x, face.y, face.width, face.height
        );
        face.mosaic = false;
      }
    }
  }

  applyMosaic(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, size: number) {
    // 強制 w/h > 0
    if (w <= 0 || h <= 0) return;
    const imageData = ctx.getImageData(x, y, w, h);
    for (let yy = 0; yy < h; yy += size) {
      for (let xx = 0; xx < w; xx += size) {
        // 取左上角像素作為區塊顏色
        const i = ((yy * w) + xx) * 4;
        const r = imageData.data[i];
        const g = imageData.data[i + 1];
        const b = imageData.data[i + 2];
        // 填滿 size*size 區塊
        for (let sy = 0; sy < size; sy++) {
          for (let sx = 0; sx < size; sx++) {
            const px = xx + sx;
            const py = yy + sy;
            if (px < w && py < h) {
              const si = ((py * w) + px) * 4;
              imageData.data[si] = r;
              imageData.data[si + 1] = g;
              imageData.data[si + 2] = b;
            }
          }
        }
      }
    }
    ctx.putImageData(imageData, x, y);
  }

  exportImage() {
    if (!this.faceCanvas) return;
    const canvas = this.faceCanvas.nativeElement;
    const link = document.createElement('a');
    link.href = canvas.toDataURL('image/png');
    link.download = 'face-mosaic.png';
    link.click();
  }
}


