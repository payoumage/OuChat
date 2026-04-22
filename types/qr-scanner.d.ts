declare module 'html5-qrcode' {
  export interface QRScannerConfig {
    fps?: number;
    qrbox?: number | { width: number; height: number };
    aspectRatio?: number;
    disableFlip?: boolean;
  }

  export class Html5QrcodeScanner {
    constructor(containerId: string, config?: QRScannerConfig, verbose?: boolean);
    render(onScanSuccess: (decodedText: string) => void, onScanFailure: (error: string) => void): void;
    clear(): void;
  }

  export enum Html5QrcodeSupportedFormats {
    QR_CODE,
  }
}

declare global {
  interface QRScanResult {
    text: string;
    type: 'contact' | 'payment' | 'transfer' | 'group';
  }
}

export {};

